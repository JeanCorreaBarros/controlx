// ControlX - convierte el teléfono en un mando para el PC.
// Se compila con el compilador de C# que ya trae Windows (ver compilar.ps1).
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Net.NetworkInformation;
using System.Net.Sockets;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Cryptography;
using System.Text;
using System.Threading;
using System.Windows.Forms;

static class Programa {
  public const int PUERTO = 8765;
  public const string SITIO = "controlx-beta.vercel.app";

  [STAThread]
  static void Main() {
    bool nuevo;
    using (var m = new Mutex(true, "ControlX_PC_unico", out nuevo)) {
      if (!nuevo) { MessageBox.Show("ControlX ya está abierto.", "ControlX"); return; }
      Application.EnableVisualStyles();
      Application.SetCompatibleTextRenderingDefault(false);
      var v = new Ventana();
      var srv = new Servidor(v);
      try { srv.Iniciar(); }
      catch (Exception e) {
        MessageBox.Show("No se pudo abrir el puerto " + PUERTO + ".\n¿Hay otro programa usándolo?\n\n" + e.Message, "ControlX");
        return;
      }
      Application.Run(v);
      Teclas.SoltarTodas();
    }
  }
}

// ---------- Código de enlace: la IP del PC en 7 letras ----------
static class Codigo {
  const string ABC = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"; // sin 0 O 1 I
  public static string DeIp(IPAddress ip) {
    byte[] b = ip.GetAddressBytes();
    ulong n = ((ulong)b[0] << 24) | ((ulong)b[1] << 16) | ((ulong)b[2] << 8) | b[3];
    var s = new char[7];
    for (int i = 6; i >= 0; i--) { s[i] = ABC[(int)(n % 32)]; n /= 32; }
    var t = new string(s);
    return t.Substring(0, 3) + "-" + t.Substring(3);
  }
  public static IPAddress IpLocal() {
    IPAddress mejor = null;
    foreach (var ni in NetworkInterface.GetAllNetworkInterfaces()) {
      if (ni.OperationalStatus != OperationalStatus.Up || ni.NetworkInterfaceType == NetworkInterfaceType.Loopback) continue;
      var p = ni.GetIPProperties();
      bool gw = false;
      foreach (var g in p.GatewayAddresses) if (g.Address.AddressFamily == AddressFamily.InterNetwork && !g.Address.Equals(IPAddress.Any)) gw = true;
      foreach (var a in p.UnicastAddresses) {
        if (a.Address.AddressFamily != AddressFamily.InterNetwork) continue;
        if (a.Address.ToString().StartsWith("169.254.")) continue;
        if (gw) return a.Address;
        if (mejor == null) mejor = a.Address;
      }
    }
    return mejor ?? IPAddress.Loopback;
  }
}

// ---------- Pulsar teclas en Windows ----------
static class Teclas {
  [StructLayout(LayoutKind.Sequential)] struct KEYBDINPUT { public ushort wVk; public ushort wScan; public uint dwFlags; public uint time; public IntPtr dwExtraInfo; }
  [StructLayout(LayoutKind.Sequential)] struct MOUSEINPUT { public int dx; public int dy; public uint mouseData; public uint dwFlags; public uint time; public IntPtr dwExtraInfo; }
  [StructLayout(LayoutKind.Explicit)] struct U { [FieldOffset(0)] public MOUSEINPUT mi; [FieldOffset(0)] public KEYBDINPUT ki; }
  [StructLayout(LayoutKind.Sequential)] struct INPUT { public uint type; public U u; }
  [DllImport("user32.dll")] static extern uint SendInput(uint n, INPUT[] i, int size);
  [DllImport("user32.dll")] static extern uint MapVirtualKey(uint code, uint type);

  static readonly Dictionary<int, int> pulsadas = new Dictionary<int, int>();
  static readonly object cerrojo = new object();

  static void Enviar(int vk, bool arriba) {
    var a = new INPUT[1];
    a[0].type = 1;
    a[0].u.ki.wVk = (ushort)vk;
    a[0].u.ki.wScan = (ushort)MapVirtualKey((uint)vk, 0);
    uint f = arriba ? 2u : 0u;
    if (vk >= 33 && vk <= 46) f |= 1u; // flechas, etc.
    a[0].u.ki.dwFlags = f;
    SendInput(1, a, Marshal.SizeOf(typeof(INPUT)));
  }
  public static void Bajar(int vk) {
    lock (cerrojo) { int n; pulsadas.TryGetValue(vk, out n); pulsadas[vk] = n + 1; if (n == 0) Enviar(vk, false); }
  }
  public static void Subir(int vk) {
    lock (cerrojo) {
      int n; if (!pulsadas.TryGetValue(vk, out n)) return;
      if (n <= 1) { pulsadas.Remove(vk); Enviar(vk, true); } else pulsadas[vk] = n - 1;
    }
  }
  public static void SoltarTodas() {
    lock (cerrojo) { foreach (var vk in pulsadas.Keys) Enviar(vk, true); pulsadas.Clear(); }
  }
  public static int Vk(string nombre) {
    switch (nombre) {
      case "SPACE": return 32; case "ENTER": return 13; case "SHIFT": return 16; case "CTRL": return 17;
      case "ALT": return 18; case "TAB": return 9; case "ESC": return 27; case "BACKSPACE": return 8;
      case "LEFT": return 37; case "UP": return 38; case "RIGHT": return 39; case "DOWN": return 40;
    }
    if (nombre.Length == 1 && ((nombre[0] >= 'A' && nombre[0] <= 'Z') || (nombre[0] >= '0' && nombre[0] <= '9'))) return nombre[0];
    return -1;
  }
}

// ---------- Servidor web + WebSocket ----------
class Servidor {
  readonly Ventana v;
  readonly byte[] html;
  readonly HashSet<int> jugadores = new HashSet<int>();
  TcpListener escucha;

  readonly byte[] icono;
  const string MANIFIESTO = "{\"name\":\"ControlX\",\"short_name\":\"ControlX\",\"start_url\":\"/\",\"display\":\"fullscreen\",\"orientation\":\"landscape\",\"background_color\":\"#0f1216\",\"theme_color\":\"#0f1216\",\"icons\":[{\"src\":\"/icono.png\",\"sizes\":\"192x192\",\"type\":\"image/png\"}]}";

  static byte[] Recurso(string nombre) {
    using (var s = Assembly.GetExecutingAssembly().GetManifestResourceStream(nombre))
    using (var ms = new MemoryStream()) { s.CopyTo(ms); return ms.ToArray(); }
  }

  public Servidor(Ventana v) {
    this.v = v;
    html = Recurso("control.html");
    icono = Recurso("icono.png");
  }

  public void Iniciar() {
    escucha = new TcpListener(IPAddress.Any, Programa.PUERTO);
    escucha.Start();
    var t = new Thread(() => {
      while (true) {
        TcpClient c;
        try { c = escucha.AcceptTcpClient(); } catch { return; }
        var h = new Thread(() => Atender(c)); h.IsBackground = true; h.Start();
      }
    });
    t.IsBackground = true; t.Start();
  }

  int NuevoJugador() { lock (jugadores) { for (int n = 1; ; n++) if (jugadores.Add(n)) { v.Jugadores(new List<int>(jugadores)); return n; } } }
  void QuitarJugador(int n) { lock (jugadores) { jugadores.Remove(n); v.Jugadores(new List<int>(jugadores)); } }

  static string LeerCabecera(NetworkStream s) {
    var sb = new StringBuilder();
    while (sb.Length < 16384) {
      int b = s.ReadByte(); if (b < 0) return null;
      sb.Append((char)b);
      if (sb.Length >= 4 && sb[sb.Length - 1] == '\n' && sb[sb.Length - 2] == '\r' && sb[sb.Length - 3] == '\n' && sb[sb.Length - 4] == '\r') return sb.ToString();
    }
    return null;
  }

  void Atender(TcpClient c) {
    try {
      c.NoDelay = true;
      var s = c.GetStream();
      string cab = LeerCabecera(s);
      if (cab == null) return;
      string[] lineas = cab.Split(new[] { "\r\n" }, StringSplitOptions.None);
      string[] primera = lineas[0].Split(' ');
      string ruta = primera.Length > 1 ? primera[1] : "/";
      var h = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
      for (int i = 1; i < lineas.Length; i++) { int p = lineas[i].IndexOf(':'); if (p > 0) h[lineas[i].Substring(0, p).Trim()] = lineas[i].Substring(p + 1).Trim(); }

      string clave;
      if (h.TryGetValue("Sec-WebSocket-Key", out clave)) { WebSocket(c, s, clave); return; }

      byte[] cuerpo; string tipo = "text/html; charset=utf-8", estado = "200 OK";
      if (ruta == "/" || ruta.StartsWith("/?")) cuerpo = html;
      else if (ruta == "/icono.png") { cuerpo = icono; tipo = "image/png"; }
      else if (ruta == "/manifest.json") { cuerpo = Encoding.UTF8.GetBytes(MANIFIESTO); tipo = "application/manifest+json"; }
      else { estado = "404 Not Found"; cuerpo = Encoding.UTF8.GetBytes("No encontrado"); tipo = "text/plain"; }
      byte[] r = Encoding.ASCII.GetBytes("HTTP/1.1 " + estado + "\r\nContent-Type: " + tipo + "\r\nContent-Length: " + cuerpo.Length + "\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n");
      s.Write(r, 0, r.Length); s.Write(cuerpo, 0, cuerpo.Length); s.Flush();
    } catch { }
    finally { try { c.Close(); } catch { } }
  }

  static void LeerExacto(NetworkStream s, byte[] b, int n) {
    int l = 0;
    while (l < n) { int r = s.Read(b, l, n - l); if (r <= 0) throw new IOException("cerrado"); l += r; }
  }

  void WebSocket(TcpClient c, NetworkStream s, string clave) {
    string acepta;
    using (var sha = SHA1.Create()) acepta = Convert.ToBase64String(sha.ComputeHash(Encoding.ASCII.GetBytes(clave + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11")));
    byte[] r = Encoding.ASCII.GetBytes("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + acepta + "\r\n\r\n");
    s.Write(r, 0, r.Length);

    string quien = ((IPEndPoint)c.Client.RemoteEndPoint).Address.ToString();
    int jugador = NuevoJugador();
    v.Registro("Jugador " + jugador + " conectado (" + quien + ")");
    var mias = new HashSet<int>();
    object cerrojo = new object();
    long ultimo = DateTime.UtcNow.Ticks;
    Action soltar = () => { lock (cerrojo) { foreach (var k in mias) Teclas.Subir(k); mias.Clear(); } };
    Action<string> enviar = txt => {
      byte[] p = Encoding.UTF8.GetBytes(txt);
      var f = new byte[2 + p.Length]; f[0] = 0x81; f[1] = (byte)p.Length; Buffer.BlockCopy(p, 0, f, 2, p.Length);
      lock (s) { try { s.Write(f, 0, f.Length); } catch { } }
    };
    // Si el teléfono deja de responder, soltar sus teclas
    var vigia = new System.Threading.Timer(_ => { if (DateTime.UtcNow.Ticks - Interlocked.Read(ref ultimo) > TimeSpan.TicksPerMillisecond * 2500) soltar(); }, null, 500, 500);
    enviar("j" + jugador);

    try {
      var cab = new byte[14];
      while (true) {
        LeerExacto(s, cab, 2);
        int op = cab[0] & 15; bool mask = (cab[1] & 128) != 0; long len = cab[1] & 127;
        if (len == 126) { LeerExacto(s, cab, 2); len = (cab[0] << 8) | cab[1]; }
        else if (len == 127) { LeerExacto(s, cab, 8); len = 0; for (int i = 0; i < 8; i++) len = (len << 8) | cab[i]; }
        if (len > 65536) break;
        var m = new byte[4]; if (mask) LeerExacto(s, m, 4);
        var p = new byte[len]; LeerExacto(s, p, (int)len);
        if (mask) for (int i = 0; i < p.Length; i++) p[i] ^= m[i & 3];
        Interlocked.Exchange(ref ultimo, DateTime.UtcNow.Ticks);
        if (op == 8) break;
        if (op == 9) { var f = new byte[2 + p.Length]; f[0] = 0x8A; f[1] = (byte)p.Length; Buffer.BlockCopy(p, 0, f, 2, p.Length); lock (s) s.Write(f, 0, f.Length); continue; }
        if (op != 1) continue;
        string t = Encoding.UTF8.GetString(p);
        if (t.Length == 0) continue;
        char o = t[0];
        if (o == 'p') { enviar("p"); continue; }
        if (o == 'x') { soltar(); continue; }
        if (o == 'o') { enviar(AbrirJuego(t.Substring(1)) ? "ok" : "oerror"); continue; }
        int vk = Teclas.Vk(t.Substring(1)); if (vk < 0) continue;
        lock (cerrojo) {
          if (o == 'd' && mias.Add(vk)) Teclas.Bajar(vk);
          else if (o == 'u' && mias.Remove(vk)) Teclas.Subir(vk);
        }
      }
    } catch { }
    vigia.Dispose();
    soltar();
    QuitarJugador(jugador);
    v.Registro("Jugador " + jugador + " desconectado");
  }

  bool AbrirJuego(string url) {
    Uri u;
    if (!Uri.TryCreate(url, UriKind.Absolute, out u) || (u.Scheme != "http" && u.Scheme != "https")) return false;
    try { Process.Start(new ProcessStartInfo(u.AbsoluteUri) { UseShellExecute = true }); } catch { return false; }
    v.Registro("Abriendo juego: " + u.Host);
    return true;
  }
}

// ---------- Ventana ----------
class Ventana : Form {
  readonly Label lCodigo, lUrl, lJug;
  readonly ListBox registro;
  readonly FlowLayoutPanel chips;
  static readonly Color[] COL = { Color.FromArgb(59, 130, 246), Color.FromArgb(239, 68, 68), Color.FromArgb(34, 197, 94), Color.FromArgb(236, 72, 153), Color.FromArgb(234, 179, 8), Color.FromArgb(139, 92, 246), Color.FromArgb(20, 184, 166), Color.FromArgb(249, 115, 22) };

  public Ventana() {
    Text = "ControlX";
    ClientSize = new Size(520, 470);
    FormBorderStyle = FormBorderStyle.FixedSingle; MaximizeBox = false;
    StartPosition = FormStartPosition.CenterScreen;
    BackColor = Color.FromArgb(15, 18, 22); ForeColor = Color.FromArgb(232, 234, 237);
    Font = new Font("Segoe UI", 10f);
    try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch { }

    var ip = Codigo.IpLocal();
    string cod = Codigo.DeIp(ip);

    Controls.Add(Etiqueta("ControlX", 20, 16, 16f, FontStyle.Bold, Color.White));
    Controls.Add(Etiqueta("Tu teléfono como mando para este PC", 22, 50, 10f, FontStyle.Regular, Color.FromArgb(154, 161, 171)));

    var caja = new Panel { Left = 20, Top = 84, Width = 480, Height = 150, BackColor = Color.FromArgb(26, 30, 37) };
    Controls.Add(caja);
    caja.Controls.Add(Etiqueta("CÓDIGO PARA TU TELÉFONO", 18, 14, 9f, FontStyle.Bold, Color.FromArgb(154, 161, 171)));
    lCodigo = Etiqueta(cod, 14, 34, 40f, FontStyle.Bold, Color.FromArgb(96, 165, 250));
    lCodigo.Font = new Font("Consolas", 40f, FontStyle.Bold);
    caja.Controls.Add(lCodigo);
    var paso = Etiqueta("En el teléfono abre  " + Programa.SITIO + "  y escribe el código.", 18, 104, 9.5f, FontStyle.Regular, Color.FromArgb(207, 211, 218));
    caja.Controls.Add(paso);
    lUrl = Etiqueta("O abre directo:  http://" + ip + ":" + Programa.PUERTO, 18, 124, 9f, FontStyle.Regular, Color.FromArgb(120, 128, 140));
    caja.Controls.Add(lUrl);

    var copiar = new Button { Text = "Copiar código", Left = 360, Top = 46, Width = 104, Height = 32, FlatStyle = FlatStyle.Flat, BackColor = Color.FromArgb(35, 40, 49), ForeColor = Color.White };
    copiar.FlatAppearance.BorderColor = Color.FromArgb(58, 65, 77);
    copiar.Click += delegate { Clipboard.SetText(cod); copiar.Text = "¡Copiado!"; };
    caja.Controls.Add(copiar);

    lJug = Etiqueta("Jugadores conectados: 0", 20, 250, 10.5f, FontStyle.Bold, Color.White);
    Controls.Add(lJug);
    chips = new FlowLayoutPanel { Left = 20, Top = 278, Width = 480, Height = 36, BackColor = BackColor };
    Controls.Add(chips);

    Controls.Add(Etiqueta("Abre tu juego en el navegador y haz clic en él: el mando enviará las teclas ahí.", 20, 320, 9f, FontStyle.Regular, Color.FromArgb(154, 161, 171)));

    registro = new ListBox { Left = 20, Top = 346, Width = 480, Height = 104, BackColor = Color.FromArgb(11, 13, 16), ForeColor = Color.FromArgb(154, 161, 171), BorderStyle = BorderStyle.None, Font = new Font("Consolas", 9f) };
    Controls.Add(registro);
    Registro("Listo. Esperando teléfonos en " + ip + ":" + Programa.PUERTO);
  }

  static Label Etiqueta(string t, int x, int y, float tam, FontStyle e, Color c) {
    return new Label { Text = t, Left = x, Top = y, AutoSize = true, Font = new Font("Segoe UI", tam, e), ForeColor = c, BackColor = Color.Transparent };
  }

  void EnUi(Action a) { if (IsHandleCreated && !IsDisposed) { try { BeginInvoke(a); } catch { } } }

  public void Registro(string t) {
    string linea = DateTime.Now.ToString("HH:mm:ss") + "  " + t;
    Action a = () => { registro.Items.Add(linea); registro.TopIndex = registro.Items.Count - 1; };
    if (IsHandleCreated) EnUi(a); else a();
  }

  public void Jugadores(List<int> lista) {
    lista.Sort();
    EnUi(() => {
      lJug.Text = "Jugadores conectados: " + lista.Count;
      chips.Controls.Clear();
      foreach (int n in lista)
        chips.Controls.Add(new Label { Text = " Jugador " + n + " ", AutoSize = true, BackColor = COL[(n - 1) % COL.Length], ForeColor = Color.White, Font = new Font("Segoe UI", 9.5f, FontStyle.Bold), Padding = new Padding(4), Margin = new Padding(0, 0, 8, 0) });
    });
  }
}
