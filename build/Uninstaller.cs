using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Windows.Forms;
using Microsoft.Win32;

[assembly: AssemblyTitle("Uninstall XL Creator Studio")]
[assembly: AssemblyProduct("XL Creator Studio")]
[assembly: AssemblyCompany("XL Exhibit Production LLC")]
[assembly: AssemblyVersion("3.8.2.0")]
[assembly: AssemblyFileVersion("3.8.2.0")]

namespace XLCreatorStudioUninstaller
{
    static class Program
    {
        private static string FindNsisUninstallerFromRegistry(RegistryKey root, string currentExe)
        {
            if (root == null) return null;
            try
            {
                using (RegistryKey key = root.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Uninstall", false))
                {
                    if (key == null) return null;
                    foreach (string sub in key.GetSubKeyNames())
                    {
                        try
                        {
                            using (RegistryKey sk = key.OpenSubKey(sub))
                            {
                                if (sk == null) continue;
                                string disp = Convert.ToString(sk.GetValue("DisplayName")) ?? "";
                                if (disp.IndexOf("XL Creator Studio", StringComparison.OrdinalIgnoreCase) < 0) continue;

                                string installLoc = (Convert.ToString(sk.GetValue("InstallLocation")) ?? "").Trim().Trim('"');
                                if (!string.IsNullOrEmpty(installLoc))
                                {
                                    string cand = Path.Combine(installLoc, "Uninstall XL Creator Studio.exe");
                                    if (File.Exists(cand) && !string.Equals(Path.GetFullPath(cand), Path.GetFullPath(currentExe), StringComparison.OrdinalIgnoreCase))
                                    {
                                        return cand;
                                    }
                                }

                                string uninstRaw = (Convert.ToString(sk.GetValue("UninstallString")) ?? "").Trim();
                                if (uninstRaw.StartsWith("\""))
                                {
                                    int endQ = uninstRaw.IndexOf('"', 1);
                                    if (endQ > 1) uninstRaw = uninstRaw.Substring(1, endQ - 1);
                                }
                                else
                                {
                                    int flagIdx = uninstRaw.IndexOf(" /", StringComparison.Ordinal);
                                    if (flagIdx > 0) uninstRaw = uninstRaw.Substring(0, flagIdx).Trim();
                                }
                                if (!string.IsNullOrEmpty(uninstRaw) && File.Exists(uninstRaw) &&
                                    !string.Equals(Path.GetFullPath(uninstRaw), Path.GetFullPath(currentExe), StringComparison.OrdinalIgnoreCase))
                                {
                                    return uninstRaw;
                                }
                            }
                        }
                        catch { }
                    }
                }
            }
            catch { }
            return null;
        }

        [STAThread]
        static void Main(string[] args)
        {
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);

            bool silent = false;
            bool purgeUserData = false;
            foreach (string a in args)
            {
                if (string.Equals(a, "/S", StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(a, "--silent", StringComparison.OrdinalIgnoreCase))
                {
                    silent = true;
                }
                if (string.Equals(a, "--purge-data", StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(a, "/PURGE", StringComparison.OrdinalIgnoreCase))
                {
                    purgeUserData = true;
                }
            }

            if (!silent)
            {
                DialogResult res = MessageBox.Show(
                    "Uninstall XL Creator Studio from this computer?\n\nYour recorded MP4 videos, Studio Profiles, and Auction Ledgers are kept safe unless you choose to delete them in the next step.",
                    "Uninstall XL Creator Studio",
                    MessageBoxButtons.YesNo,
                    MessageBoxIcon.Question
                );
                if (res != DialogResult.Yes) return;

                DialogResult dataRes = MessageBox.Show(
                    "Do you want to KEEP your recorded MP4 videos, Studio Profiles, custom scripts, and Auction Ledgers?\n\n• Click Yes (Recommended) to keep your recordings and settings.\n• Click No to permanently delete all local studio data.",
                    "Keep Recorded Videos & Profiles?",
                    MessageBoxButtons.YesNo,
                    MessageBoxIcon.Warning,
                    MessageBoxDefaultButton.Button1
                );
                purgeUserData = (dataRes == DialogResult.No);
            }

            try
            {
                foreach (Process p in Process.GetProcessesByName("XL Creator Studio"))
                {
                    try { p.Kill(); p.WaitForExit(3000); } catch { }
                }
            }
            catch { }

            string localAppData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            string appData = Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData);
            string programFiles = Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles);
            string desktop = Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory);
            string startMenu = Environment.GetFolderPath(Environment.SpecialFolder.Programs);
            string currentExe = Assembly.GetExecutingAssembly().Location;

            // 1. Run real NSIS uninstaller regardless of custom/per-user/per-machine install directory
            string nsisUninst = FindNsisUninstallerFromRegistry(Registry.CurrentUser, currentExe)
                             ?? FindNsisUninstallerFromRegistry(Registry.LocalMachine, currentExe);
            if (string.IsNullOrEmpty(nsisUninst))
            {
                string[] fallbackCandidates = new string[]
                {
                    Path.Combine(localAppData, "Programs", "XL Creator Studio", "Uninstall XL Creator Studio.exe"),
                    Path.Combine(localAppData, "Programs", "xl-creator-studio", "Uninstall XL Creator Studio.exe"),
                    Path.Combine(programFiles, "XL Creator Studio", "Uninstall XL Creator Studio.exe")
                };
                foreach (string c in fallbackCandidates)
                {
                    if (File.Exists(c) && !string.Equals(Path.GetFullPath(c), Path.GetFullPath(currentExe), StringComparison.OrdinalIgnoreCase))
                    {
                        nsisUninst = c;
                        break;
                    }
                }
            }

            if (!string.IsNullOrEmpty(nsisUninst) && File.Exists(nsisUninst))
            {
                try
                {
                    ProcessStartInfo psi = new ProcessStartInfo(nsisUninst, "/S")
                    {
                        UseShellExecute = false,
                        CreateNoWindow = true
                    };
                    Process proc = Process.Start(psi);
                    if (proc != null) proc.WaitForExit(15000);
                }
                catch { }
            }

            // 2. Remove shortcuts
            string[] shortcuts = new string[]
            {
                Path.Combine(desktop, "XL Creator Studio.lnk"),
                Path.Combine(startMenu, "XL Creator Studio.lnk"),
                Path.Combine(startMenu, "XL Creator Studio", "XL Creator Studio.lnk"),
                Path.Combine(startMenu, "XL Creator Studio", "Uninstall XL Creator Studio.lnk")
            };
            foreach (string lnk in shortcuts)
            {
                try { if (File.Exists(lnk)) File.Delete(lnk); } catch { }
            }
            try
            {
                string smFolder = Path.Combine(startMenu, "XL Creator Studio");
                if (Directory.Exists(smFolder)) Directory.Delete(smFolder, true);
            }
            catch { }

            // 3. Remove updater cache & program folders; only delete user recordings/profiles if explicitly requested
            string[] progDirs = new string[]
            {
                Path.Combine(localAppData, "xl-creator-studio-updater"),
                Path.Combine(localAppData, "Programs", "XL Creator Studio"),
                Path.Combine(localAppData, "Programs", "xl-creator-studio")
            };
            foreach (string dir in progDirs)
            {
                try { if (Directory.Exists(dir)) Directory.Delete(dir, true); } catch { }
            }

            if (purgeUserData)
            {
                string[] userDirs = new string[]
                {
                    Path.Combine(appData, "XL Creator Studio"),
                    Path.Combine(appData, "xl-creator-studio")
                };
                foreach (string dir in userDirs)
                {
                    try { if (Directory.Exists(dir)) Directory.Delete(dir, true); } catch { }
                }
            }

            // 4. Clean registry entry if present
            try
            {
                using (RegistryKey key = Registry.CurrentUser.OpenSubKey(@"Software\Microsoft\Windows\CurrentVersion\Uninstall", true))
                {
                    if (key != null)
                    {
                        foreach (string sub in key.GetSubKeyNames())
                        {
                            try
                            {
                                using (RegistryKey sk = key.OpenSubKey(sub))
                                {
                                    string disp = sk != null ? Convert.ToString(sk.GetValue("DisplayName")) : "";
                                    if (disp.IndexOf("XL Creator Studio", StringComparison.OrdinalIgnoreCase) >= 0)
                                    {
                                        key.DeleteSubKeyTree(sub, false);
                                    }
                                }
                            }
                            catch { }
                        }
                    }
                }
            }
            catch { }

            if (!silent)
            {
                MessageBox.Show(
                    "XL Creator Studio has been completely uninstalled.",
                    "Uninstall Complete",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Information
                );
            }
        }
    }
}
