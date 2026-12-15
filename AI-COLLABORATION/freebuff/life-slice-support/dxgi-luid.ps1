$ErrorActionPreference = 'Stop'
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;

public static class LuidTool {
  [DllImport("dxgi.dll")]
  static extern int CreateDXGIFactory1(ref Guid riid, out IDXGIFactory1 ppFactory);

  [StructLayout(LayoutKind.Sequential)]
  public struct LUID { public uint Low; public int High; }

  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
  public struct DXGI_ADAPTER_DESC1 {
    [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 128)] public string Description;
    public uint VendorId; public uint DeviceId; public uint SubSysId; public uint Revision;
    public UIntPtr DedicatedVideoMemory; public UIntPtr DedicatedSystemMemory; public UIntPtr SharedSystemMemory;
    public LUID AdapterLuid; public uint Flags;
  }

  [ComImport, Guid("770aae78-f26f-4dba-a829-253c83d1b387"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IDXGIFactory1 {
    [PreserveSig] int SetPrivateData(ref Guid Name, uint DataSize, IntPtr pData);
    [PreserveSig] int SetPrivateDataInterface(ref Guid Name, [MarshalAs(UnmanagedType.IUnknown)] object pUnknown);
    [PreserveSig] int GetPrivateData(ref Guid Name, ref uint pDataSize, IntPtr pData);
    [PreserveSig] int GetParent(ref Guid riid, out IntPtr ppParent);
    [PreserveSig] int EnumAdapters(uint Adapter, out IntPtr ppAdapter);
    [PreserveSig] int MakeWindowAssociation(IntPtr WindowHandle, uint Flags);
    [PreserveSig] int GetWindowAssociation(out IntPtr pWindowHandle);
    [PreserveSig] int CreateSwapChain(IntPtr pDevice, IntPtr pDesc, out IntPtr ppSwapChain);
    [PreserveSig] int CreateSoftwareAdapter(IntPtr Module, out IntPtr ppAdapter);
    [PreserveSig] int EnumAdapters1(uint Adapter, out IDXGIAdapter1 ppAdapter);
    [PreserveSig] int IsCurrent();
  }

  [ComImport, Guid("29038f61-3839-4626-91fd-086879011a05"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  interface IDXGIAdapter1 {
    [PreserveSig] int SetPrivateData(ref Guid Name, uint DataSize, IntPtr pData);
    [PreserveSig] int SetPrivateDataInterface(ref Guid Name, [MarshalAs(UnmanagedType.IUnknown)] object pUnknown);
    [PreserveSig] int GetPrivateData(ref Guid Name, ref uint pDataSize, IntPtr pData);
    [PreserveSig] int GetParent(ref Guid riid, out IntPtr ppParent);
    [PreserveSig] int EnumOutputs(uint Output, out IntPtr ppOutput);
    [PreserveSig] int GetDesc(IntPtr pDesc);
    [PreserveSig] int CheckInterfaceSupport(ref Guid InterfaceName, out long pUMDVersion);
    [PreserveSig] int GetDesc1(out DXGI_ADAPTER_DESC1 pDesc);
  }

  public static string Adapters() {
    Guid g = new Guid("770aae78-f26f-4dba-a829-253c83d1b387");
    IDXGIFactory1 f;
    int hr = CreateDXGIFactory1(ref g, out f);
    if (hr != 0) return "CreateDXGIFactory1 failed 0x" + hr.ToString("X8");
    var sb = new System.Text.StringBuilder();
    for (uint i = 0; i < 16; i++) {
      IDXGIAdapter1 a;
      if (f.EnumAdapters1(i, out a) != 0) break;
      DXGI_ADAPTER_DESC1 d;
      a.GetDesc1(out d);
      sb.AppendLine(d.AdapterLuid.High + "," + d.AdapterLuid.Low + "\tflags=" + d.Flags + "\t" + d.Description);
    }
    return sb.ToString();
  }
}
'@
[LuidTool]::Adapters()
