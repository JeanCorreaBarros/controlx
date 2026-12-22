Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class Teclas {
  [StructLayout(LayoutKind.Sequential)] struct KEYBDINPUT { public ushort wVk; public ushort wScan; public uint dwFlags; public uint time; public IntPtr dwExtraInfo; }
  [StructLayout(LayoutKind.Sequential)] struct MOUSEINPUT { public int dx; public int dy; public uint mouseData; public uint dwFlags; public uint time; public IntPtr dwExtraInfo; }
  [StructLayout(LayoutKind.Explicit)] struct U { [FieldOffset(0)] public MOUSEINPUT mi; [FieldOffset(0)] public KEYBDINPUT ki; }
  [StructLayout(LayoutKind.Sequential)] struct INPUT { public uint type; public U u; }
  [DllImport("user32.dll")] static extern uint SendInput(uint n, INPUT[] i, int size);
  [DllImport("user32.dll")] static extern uint MapVirtualKey(uint code, uint type);
  static void Send(ushort vk, bool up) {
    INPUT[] a = new INPUT[1];
    a[0].type = 1;
    a[0].u.ki.wVk = vk;
    a[0].u.ki.wScan = (ushort)MapVirtualKey(vk, 0);
    uint f = up ? 2u : 0u;
    if (vk >= 33 && vk <= 46) f |= 1u; // flechas, etc.: tecla extendida
    a[0].u.ki.dwFlags = f;
    SendInput(1, a, Marshal.SizeOf(typeof(INPUT)));
  }
  public static void Run() {
    string l;
    while ((l = Console.In.ReadLine()) != null) {
      string[] p = l.Split(' ');
      ushort vk;
      if (p.Length == 2 && ushort.TryParse(p[1], out vk)) Send(vk, p[0] == "u");
    }
  }
}
'@
[Teclas]::Run()
