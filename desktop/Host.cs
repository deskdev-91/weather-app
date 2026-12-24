using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace WeatherApp
{
    internal static class Program
    {
        internal static readonly string LogPath = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "DoubaoWeather", "error.log");

        internal static void Log(string text)
        {
            try
            {
                Directory.CreateDirectory(Path.GetDirectoryName(LogPath));
                File.AppendAllText(LogPath, DateTime.Now.ToString("yyyy-MM-dd HH:mm:ss") + "  " + text + Environment.NewLine);
            }
            catch { }
        }

        [STAThread]
        private static void Main()
        {
            AppDomain.CurrentDomain.UnhandledException += delegate(object s, UnhandledExceptionEventArgs e)
            {
                Log("UNHANDLED: " + (e.ExceptionObject == null ? "null" : e.ExceptionObject.ToString()));
            };
            Application.ThreadException += delegate(object s, System.Threading.ThreadExceptionEventArgs e)
            {
                Log("THREAD: " + (e.Exception == null ? "null" : e.Exception.ToString()));
            };
            try
            {
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                Application.Run(new MainForm());
            }
            catch (Exception ex)
            {
                Log("MAIN: " + ex.ToString());
                MessageBox.Show("启动失败：\n\n" + ex.Message, "天气", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }
    }

    public class MainForm : Form
    {
        private WebView2 web;
        private readonly string assetsDir;

        private const int WM_NCHITTEST = 0x0084;
        private const int HTCLIENT = 1, HTLEFT = 10, HTRIGHT = 11, HTTOP = 12, HTTOPLEFT = 13,
            HTTOPRIGHT = 14, HTBOTTOM = 15, HTBOTTOMLEFT = 16, HTBOTTOMRIGHT = 17, HTCAPTION = 2;
        private const int WM_NCLBUTTONDOWN = 0x00A1;

        [System.Runtime.InteropServices.DllImport("user32.dll")]
        private static extern bool ReleaseCapture();
        [System.Runtime.InteropServices.DllImport("user32.dll")]
        private static extern IntPtr SendMessage(IntPtr hWnd, int msg, IntPtr wParam, IntPtr lParam);

        public MainForm()
        {
            assetsDir = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "app");

            // 无边框窗口：标题栏与窗口按钮都交给页面自己画
            FormBorderStyle = FormBorderStyle.None;
            Text = "天气";
            ClientSize = new Size(1240, 880);
            MinimumSize = new Size(880, 660);
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Color.FromArgb(12, 22, 36);
            AutoScaleMode = AutoScaleMode.None;
            try
            {
                string ico = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "icon.ico");
                if (File.Exists(ico)) Icon = new Icon(ico);
            }
            catch { }

            web = new WebView2();
            web.Dock = DockStyle.Fill;
            Controls.Add(web);
            Load += OnLoaded;
        }

        /* 无边框窗口自己处理边缘拖拽缩放 */
        protected override void WndProc(ref Message m)
        {
            if (m.Msg == WM_NCHITTEST)
            {
                base.WndProc(ref m);
                if ((int)m.Result == HTCLIENT && WindowState == FormWindowState.Normal)
                {
                    int lp = m.LParam.ToInt32();
                    Point p = PointToClient(new Point(lp & 0xFFFF, (lp >> 16) & 0xFFFF));
                    int b = 6;
                    bool l = p.X <= b, r = p.X >= ClientSize.Width - b;
                    bool t = p.Y <= b, bo = p.Y >= ClientSize.Height - b;
                    if (t && l) m.Result = (IntPtr)HTTOPLEFT;
                    else if (t && r) m.Result = (IntPtr)HTTOPRIGHT;
                    else if (bo && l) m.Result = (IntPtr)HTBOTTOMLEFT;
                    else if (bo && r) m.Result = (IntPtr)HTBOTTOMRIGHT;
                    else if (l) m.Result = (IntPtr)HTLEFT;
                    else if (r) m.Result = (IntPtr)HTRIGHT;
                    else if (t) m.Result = (IntPtr)HTTOP;
                    else if (bo) m.Result = (IntPtr)HTBOTTOM;
                }
                return;
            }
            base.WndProc(ref m);
        }

        /* 页面顶栏拖动 / 窗口按钮 */
        private void OnWebMessage(object sender, CoreWebView2WebMessageReceivedEventArgs e)
        {
            string msg;
            try { msg = e.TryGetWebMessageAsString(); }
            catch { return; }
            if (msg == null) return;
            switch (msg)
            {
                case "drag":
                    ReleaseCapture();
                    SendMessage(Handle, WM_NCLBUTTONDOWN, (IntPtr)HTCAPTION, IntPtr.Zero);
                    break;
                case "min":
                    WindowState = FormWindowState.Minimized;
                    break;
                case "max":
                    ToggleMaximize();
                    break;
                case "close":
                    Close();
                    break;
            }
        }

        private void ToggleMaximize()
        {
            if (WindowState == FormWindowState.Maximized)
            {
                WindowState = FormWindowState.Normal;
            }
            else
            {
                MaximizedBounds = Screen.FromControl(this).WorkingArea;
                WindowState = FormWindowState.Maximized;
            }
        }

        private async void OnLoaded(object sender, EventArgs e)
        {
            try
            {
                string dataDir = Path.Combine(
                    Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                    "DoubaoWeather", "WebView2");
                Directory.CreateDirectory(dataDir);

                CoreWebView2Environment env = await CoreWebView2Environment.CreateAsync(null, dataDir);
                await web.EnsureCoreWebView2Async(env);

                CoreWebView2 core = web.CoreWebView2;
                core.Settings.AreDevToolsEnabled = false;
                core.Settings.AreDefaultContextMenusEnabled = false;
                core.Settings.IsStatusBarEnabled = false;
                core.Settings.IsZoomControlEnabled = false;
                core.Settings.IsPasswordAutosaveEnabled = false;
                core.Settings.IsGeneralAutofillEnabled = false;
                core.Settings.IsSwipeNavigationEnabled = false;

                core.NewWindowRequested += OnNewWindow;
                core.NavigationCompleted += OnNavDone;
                core.WebMessageReceived += OnWebMessage;

                // 中国天气网接口（http）由宿主进程代理抓取，页面通过 host object 调用
                core.AddHostObjectToScript("cnweather", new CnBridge());

                if (!Directory.Exists(assetsDir))
                {
                    MessageBox.Show(this, "缺少 app 资源目录：" + assetsDir, "天气", MessageBoxButtons.OK, MessageBoxIcon.Error);
                    return;
                }

                core.SetVirtualHostNameToFolderMapping("weather.app", assetsDir, CoreWebView2HostResourceAccessKind.Allow);
                string startUrl = "https://weather.app/index.html";
                core.Navigate(startUrl);
            }
            catch (Exception ex)
            {
                MessageBox.Show(this,
                    "无法启动内置浏览器内核（WebView2）。\n\n" + ex.Message +
                    "\n\n请确认系统已安装 Microsoft Edge WebView2 Runtime。",
                    "天气", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }

        private void OnNavDone(object sender, CoreWebView2NavigationCompletedEventArgs e)
        {
            if (!e.IsSuccess)
            {
                Text = "天气 · Weather（加载失败：" + e.WebErrorStatus + "）";
            }
        }

        private void OnNewWindow(object sender, CoreWebView2NewWindowRequestedEventArgs e)
        {
            e.Handled = true;
            try { Process.Start(e.Uri); } catch { }
        }
    }

    /* 供页面调用的桥：把中国天气网（http）的数据取回来，绕开 https 混合内容限制 */
    [System.Runtime.InteropServices.ComVisible(true)]
    [System.Runtime.InteropServices.ClassInterface(System.Runtime.InteropServices.ClassInterfaceType.AutoDual)]
    public class CnBridge
    {
        public string Fetch(string code)
        {
            if (!IsDigits(code)) return "{\"status\":\"error\",\"message\":\"invalid city code\"}";
            string url = "http://t.weather.itboy.net/api/weather/city/" + code;
            try
            {
                System.Net.HttpWebRequest req = (System.Net.HttpWebRequest)System.Net.WebRequest.Create(url);
                req.UserAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) WeatherApp";
                req.Timeout = 10000;
                req.ReadWriteTimeout = 10000;
                req.AutomaticDecompression = System.Net.DecompressionMethods.GZip | System.Net.DecompressionMethods.Deflate;
                using (System.Net.HttpWebResponse resp = (System.Net.HttpWebResponse)req.GetResponse())
                using (System.IO.StreamReader sr = new System.IO.StreamReader(resp.GetResponseStream(), System.Text.Encoding.UTF8))
                {
                    string body = sr.ReadToEnd();
                    Program.Log("CN-API ok " + code + " len=" + body.Length);
                    return body;
                }
            }
            catch (Exception ex)
            {
                Program.Log("CN-API fail " + code + ": " + ex.Message);
                return "{\"status\":\"error\",\"message\":\"" +
                    ex.Message.Replace("\\", "/").Replace("\"", "'").Replace("\r", " ").Replace("\n", " ") + "\"}";
            }
        }

        private static bool IsDigits(string s)
        {
            if (string.IsNullOrEmpty(s) || s.Length < 6 || s.Length > 12) return false;
            for (int i = 0; i < s.Length; i++)
            {
                if (s[i] < '0' || s[i] > '9') return false;
            }
            return true;
        }
    }
}
