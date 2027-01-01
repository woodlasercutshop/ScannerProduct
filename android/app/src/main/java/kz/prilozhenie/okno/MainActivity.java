package kz.prilozhenie.okno;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.content.pm.*;
import android.graphics.Color;
import android.media.MediaScannerConnection;
import android.net.Uri;
import android.net.http.SslError;
import android.os.*;
import android.print.*;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import androidx.core.content.FileProvider;
import androidx.webkit.*;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.function.Consumer;
import org.json.*;

/** Показывает приложение с домашнего сервера и связывает его с функциями телефона. */
public class MainActivity extends Activity {
  private WebView web, pop;
  private FrameLayout root;
  private View full, popBox;
  private WebChromeClient.CustomViewCallback fullDone;
  private ValueCallback<Uri[]> files;
  private Uri shot;
  private boolean failed, repaired;
  private final Map<Integer, Consumer<Boolean>> asks = new HashMap<>();
  private int code = 100;

  private boolean debug() { return (getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0; }
  /** Адрес приложения. Учебная сборка может взять другой адрес. */
  private String site() { return debug() ? getSharedPreferences("debug", MODE_PRIVATE).getString("site", BuildConfig.SITE) : BuildConfig.SITE; }
  private String origin() { String s = site(); return s.substring(0, s.indexOf('/', 8)); }
  private boolean mine(Uri u) { String s = u.toString(), b = site(); return s.startsWith(b) || (s + "/").equals(b); }
  private boolean kk() { return "kk".equals(Locale.getDefault().getLanguage()); }
  private String t(String ru, String kk) { return kk() ? kk : ru; }

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    if (debug()) WebView.setWebContentsDebuggingEnabled(true);
    root = new FrameLayout(this); web = new WebView(this); root.addView(web); setContentView(root);
    web.setBackgroundColor(getColor(R.color.bg));
    common(web);
    WebSettings s = web.getSettings(); s.setSupportMultipleWindows(true); s.setJavaScriptCanOpenWindowsAutomatically(true);
    CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);
    // Долгое нажатие работает только в полях ввода. Текст и картинки не выделяются.
    web.setOnLongClickListener(v -> web.getHitTestResult().getType() != WebView.HitTestResult.EDIT_TEXT_TYPE);
    if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER) && WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
      Set<String> me = Collections.singleton(origin());
      WebViewCompat.addWebMessageListener(web, "ApkHost", me, (v, m, o, main, reply) -> { if (main) host(m.getData(), reply); });
      WebViewCompat.addDocumentStartJavaScript(web, asset("most.js"), me);
    }
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { if (!r.isForMainFrame() || mine(r.getUrl())) return false; outside(r.getUrl()); return true; }
      @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) { if (r.isForMainFrame()) fail(); }
      @Override public void onReceivedHttpError(WebView v, WebResourceRequest r, WebResourceResponse e) { if (r.isForMainFrame() && e.getStatusCode() >= 500) fail(); }
      @Override public void onReceivedSslError(WebView v, SslErrorHandler h, SslError e) { h.cancel(); if (e.getUrl() != null && mine(Uri.parse(e.getUrl()))) fail(); }
      @Override public void onPageStarted(WebView v, String u, android.graphics.Bitmap i) { if (failed && u != null && mine(Uri.parse(u))) { failed = false; repaired = true; } }
      // Цвет приложения виден только до открытия страницы. Потом основа белая, как в браузере.
      @Override public void onPageCommitVisible(WebView v, String u) { v.setBackgroundColor(Color.WHITE); }
      @Override public void onPageFinished(WebView v, String u) { if (!failed && repaired && u != null && mine(Uri.parse(u))) { repaired = false; v.clearHistory(); } }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
    });
    web.setWebChromeClient(new WebChromeClient() {
      @Override public void onPermissionRequest(PermissionRequest q) {
        if (!Arrays.asList(q.getResources()).contains(PermissionRequest.RESOURCE_VIDEO_CAPTURE) || !same(q.getOrigin())) { q.deny(); return; }
        ask(Manifest.permission.CAMERA, g -> { if (g) q.grant(new String[]{PermissionRequest.RESOURCE_VIDEO_CAPTURE}); else { q.deny(); toast(t("Разрешите камеру в настройках телефона", "Телефон баптауларында камераға рұқсат беріңіз")); } });
      }
      @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
        if (files != null) files.onReceiveValue(null); files = cb; shot = null; List<String> m = types(p);
        boolean pic = m.isEmpty(); for (String x : m) pic |= x.startsWith("image/") || x.equals("*/*");
        if (!pic || !getPackageManager().hasSystemFeature(PackageManager.FEATURE_CAMERA_ANY)) choose(p, m, false);
        else ask(Manifest.permission.CAMERA, g -> { if (p.isCaptureEnabled() && g) start(camera()); else choose(p, m, g); });
        return true;
      }
      @Override public boolean onCreateWindow(WebView v, boolean dialog, boolean gesture, Message msg) { popup(msg); return true; }
      @Override public void onShowCustomView(View v, CustomViewCallback cb) { if (full != null) { cb.onCustomViewHidden(); return; } full = v; fullDone = cb; root.addView(v, new FrameLayout.LayoutParams(-1, -1)); web.setVisibility(View.GONE); getWindow().addFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN | WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); }
      @Override public void onHideCustomView() { if (full == null) return; root.removeView(full); full = null; web.setVisibility(View.VISIBLE); getWindow().clearFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN | WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); fullDone.onCustomViewHidden(); }
    });
    web.setDownloadListener((u, ua, cd, mime, len) -> load(u, ua, cd, mime));
    if (b == null || web.restoreState(b) == null) web.loadUrl(site());
    if (b == null) fresh();
  }
  /** Старая программа просмотра страниц не открывает приложение. Её обновляет Google Play. */
  private void fresh() {
    PackageInfo p = WebViewCompat.getCurrentWebViewPackage(this); int v; try { v = Integer.parseInt(p.versionName.split("\\.")[0]); } catch (Exception e) { return; }
    if (v >= 90) return; String n = p.packageName;
    new AlertDialog.Builder(this).setMessage(t("На телефоне старая версия программы «" + ("com.android.chrome".equals(n) ? "Chrome" : "Android System WebView") + "». Обновите её. Потом откройте приложение снова.", "Телефонда «" + ("com.android.chrome".equals(n) ? "Chrome" : "Android System WebView") + "» бағдарламасының ескі нұсқасы тұр. Оны жаңартыңыз. Содан кейін қолданбаны қайта ашыңыз."))
      .setPositiveButton(t("Обновить", "Жаңарту"), (d, w) -> { try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + n))); } catch (Exception e) { outside(Uri.parse("https://play.google.com/store/apps/details?id=" + n)); } }).setNegativeButton(t("Закрыть", "Жабу"), null).show();
  }
  private void common(WebView w) {
    WebSettings s = w.getSettings();
    s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setMediaPlaybackRequiresUserGesture(false); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setTextZoom(100); s.setUseWideViewPort(true); s.setLoadWithOverviewMode(true);
  }
  @Override protected void onSaveInstanceState(Bundle o) { super.onSaveInstanceState(o); web.saveState(o); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onPause() { super.onPause(); CookieManager.getInstance().flush(); }
  @Override protected void onDestroy() { closePop(); web.destroy(); super.onDestroy(); }
  @Override public void onBackPressed() {
    if (full != null) { web.getWebChromeClient().onHideCustomView(); return; }
    if (pop != null) { closePop(); return; }
    if (web.canGoBack() && !failed) web.goBack(); else moveTaskToBack(true);
  }

  private String asset(String n) { try (InputStream i = getAssets().open(n)) { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] x = new byte[8192]; int k; while ((k = i.read(x)) > 0) o.write(x, 0, k); return new String(o.toByteArray(), StandardCharsets.UTF_8); } catch (IOException e) { return ""; } }
  private String hex(int c) { return String.format("#%06x", getColor(c) & 0xFFFFFF); }
  private void fail() {
    failed = true;
    String h = "<meta name=viewport content='width=device-width'><style>body{margin:0;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;background:" + hex(R.color.bar) + ";color:#fff;font:18px/1.45 sans-serif;text-align:center;-webkit-user-select:none}p{margin:0 24px 24px}a{background:#fff;color:#111;text-decoration:none;padding:14px 28px;border-radius:12px;font-weight:700}</style><body><p>" + t("Нет связи с сервером.<br>Проверьте интернет.", "Сервермен байланыс жоқ.<br>Интернетті тексеріңіз.") + "</p><a href='" + site() + "'>" + t("Повторить", "Қайталау") + "</a><script>addEventListener('online',function(){location.href='" + site() + "'})</script>";
    web.post(() -> web.loadDataWithBaseURL(null, h, "text/html", "utf-8", null));
  }
  private boolean same(Uri o) { Uri m = Uri.parse(origin()); return String.valueOf(o.getScheme()).equals(m.getScheme()) && String.valueOf(o.getHost()).equals(m.getHost()) && o.getPort() == m.getPort(); }
  private void toast(String s) { runOnUiThread(() -> Toast.makeText(this, s, Toast.LENGTH_LONG).show()); }

  /** Ссылка вне приложения: WhatsApp, Kaspi, телефон, карта, другой сайт. */
  private void outside(Uri u) {
    String s = String.valueOf(u.getScheme()).toLowerCase(Locale.ROOT);
    if (Arrays.asList("file", "content", "javascript", "data", "blob", "about", "null").contains(s)) return;
    try {
      if (!s.equals("intent")) { startActivity(new Intent(s.equals("tel") ? Intent.ACTION_DIAL : Intent.ACTION_VIEW, u)); return; }
      Intent i = Intent.parseUri(u.toString(), Intent.URI_INTENT_SCHEME); i.addCategory(Intent.CATEGORY_BROWSABLE); i.setComponent(null); i.setSelector(null);
      String f = i.getStringExtra("browser_fallback_url");
      try { startActivity(i); } catch (ActivityNotFoundException e) { if (f != null && f.startsWith("https://")) startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(f))); else throw e; }
    } catch (Exception e) { toast(t("На телефоне нет приложения для этой ссылки", "Телефонда бұл сілтемеге қосымша жоқ")); }
  }

  /** Новое окно. Ссылка уходит в нужное приложение. Страница для печати видна здесь. */
  private void popup(Message msg) {
    closePop(); WebView p = pop = new WebView(this); common(p);
    p.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) { if (r.isForMainFrame()) { gone(p, r.getUrl()); return true; } return false; }
      @Override public void onPageStarted(WebView v, String u, android.graphics.Bitmap i) { if (u != null && u.startsWith("http")) { v.stopLoading(); gone(p, Uri.parse(u)); } }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) { recreate(); return true; }
    });
    p.setWebChromeClient(new WebChromeClient() { @Override public void onCloseWindow(WebView w) { if (pop == p) closePop(); } });
    LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.VERTICAL); l.setBackgroundColor(Color.WHITE); l.setVisibility(View.INVISIBLE);
    Button x = new Button(this); x.setText(t("Закрыть", "Жабу")); x.setAllCaps(false); x.setTextColor(Color.WHITE); x.setBackgroundColor(getColor(R.color.bar)); x.setOnClickListener(v -> closePop());
    l.addView(x, new LinearLayout.LayoutParams(-1, -2)); l.addView(p, new LinearLayout.LayoutParams(-1, 0, 1)); popBox = l; root.addView(l, new FrameLayout.LayoutParams(-1, -1));
    ((WebView.WebViewTransport) msg.obj).setWebView(p); msg.sendToTarget();
    l.postDelayed(() -> { if (pop == p) l.setVisibility(View.VISIBLE); }, 400);
  }
  private void gone(WebView p, Uri u) { if (pop != p) return; root.post(() -> { if (pop == p) closePop(); }); if (mine(u)) web.loadUrl(u.toString()); else outside(u); }
  private void closePop() { if (pop == null) return; WebView p = pop; pop = null; root.removeView(popBox); popBox = null; ((ViewGroup) p.getParent()).removeView(p); p.destroy(); }

  private void ask(String p, Consumer<Boolean> f) { if (checkSelfPermission(p) == PackageManager.PERMISSION_GRANTED) { f.accept(true); return; } asks.put(++code, f); requestPermissions(new String[]{p}, code); }
  @Override public void onRequestPermissionsResult(int c, String[] p, int[] r) { Consumer<Boolean> f = asks.remove(c); if (f != null) f.accept(r.length > 0 && r[0] == PackageManager.PERMISSION_GRANTED); }

  // ---------- Выбор файла и камера ----------
  private List<String> types(WebChromeClient.FileChooserParams p) {
    Set<String> t = new LinkedHashSet<>();
    for (String a : p.getAcceptTypes()) for (String x : a.split(",")) { x = x.trim(); if (x.startsWith(".")) { x = MimeTypeMap.getSingleton().getMimeTypeFromExtension(x.substring(1).toLowerCase(Locale.ROOT)); if (x == null) return Collections.singletonList("*/*"); } if (x.contains("/")) t.add(x); }
    return new ArrayList<>(t);
  }
  private void choose(WebChromeClient.FileChooserParams p, List<String> t, boolean cam) {
    // Телефоны по-разному называют таблицы CSV. Поэтому для таблиц показаны все файлы.
    for (String x : t) if (x.contains("csv") || x.contains("comma-separated")) { t = Collections.singletonList("*/*"); break; }
    Intent i = new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType(t.size() == 1 ? t.get(0) : "*/*"); if (t.size() > 1) i.putExtra(Intent.EXTRA_MIME_TYPES, t.toArray(new String[0]));
    i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, p.getMode() == WebChromeClient.FileChooserParams.MODE_OPEN_MULTIPLE);
    if (cam) i = Intent.createChooser(i, t("Фото или файл", "Фото немесе файл")).putExtra(Intent.EXTRA_INITIAL_INTENTS, new Intent[]{camera()});
    start(i);
  }
  private File out(String n) { File d = new File(getCacheDir(), "out/" + System.nanoTime()); d.mkdirs(); File[] old = d.getParentFile().listFiles(); if (old != null) for (File f : old) if (System.currentTimeMillis() - f.lastModified() > 86400000) { File[] in = f.listFiles(); if (in != null) for (File x : in) x.delete(); f.delete(); } return new File(d, n); }
  private Uri give(File f) { return FileProvider.getUriForFile(this, getPackageName() + ".files", f); }
  private Intent camera() { shot = give(out("foto.jpg")); Intent i = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, shot).addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION | Intent.FLAG_GRANT_READ_URI_PERMISSION); i.setClipData(ClipData.newRawUri("", shot)); return i; }
  private void start(Intent i) { try { startActivityForResult(i, 1); } catch (Exception e) { done(null); toast(t("Телефон не открыл выбор файла", "Телефон файл таңдауды ашпады")); } }
  private void done(Uri[] u) { if (files != null) files.onReceiveValue(u); files = null; }
  @Override protected void onActivityResult(int c, int r, Intent d) {
    if (c != 1) return; if (r != RESULT_OK) { done(null); return; }
    List<Uri> l = new ArrayList<>(); if (d != null && d.getClipData() != null && d.getClipData().getItemCount() > 0) for (int i = 0; i < d.getClipData().getItemCount(); i++) { Uri u = d.getClipData().getItemAt(i).getUri(); if (u != null) l.add(u); } else if (d != null && d.getData() != null) l.add(d.getData());
    if (l.isEmpty() && shot != null) l.add(shot);
    l.removeIf(u -> !"content".equals(u.getScheme())); done(l.isEmpty() ? null : l.toArray(new Uri[0]));
  }

  // ---------- Сохранение файлов ----------
  private void load(String u, String ua, String cd, String mime) {
    if (!u.startsWith("http")) return;
    Runnable go = () -> { try {
      String n = URLUtil.guessFileName(u, cd, mime); DownloadManager.Request q = new DownloadManager.Request(Uri.parse(u)).setMimeType(mime).addRequestHeader("User-Agent", ua).setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED).setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, n);
      String k = CookieManager.getInstance().getCookie(u); if (k != null) q.addRequestHeader("Cookie", k); getSystemService(DownloadManager.class).enqueue(q); toast(t("Файл загружается: ", "Файл жүктелуде: ") + n);
    } catch (Exception e) { outside(Uri.parse(u)); } };
    if (Build.VERSION.SDK_INT >= 29) go.run(); else ask(Manifest.permission.WRITE_EXTERNAL_STORAGE, g -> go.run());
  }
  private static String clean(String n) { n = n.replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_").replaceAll("^\\.+", "_"); return n.isEmpty() ? "file" : n.length() > 120 ? n.substring(n.length() - 120) : n; }
  private void save(String n, String mime, byte[] d, Consumer<Boolean> f) {
    Runnable go = () -> new Thread(() -> { boolean ok = false; try {
      if (Build.VERSION.SDK_INT >= 29) { ContentValues v = new ContentValues(); v.put(MediaStore.MediaColumns.DISPLAY_NAME, n); if (!mime.isEmpty()) v.put(MediaStore.MediaColumns.MIME_TYPE, mime.split(";")[0]); try (OutputStream o = getContentResolver().openOutputStream(getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, v))) { o.write(d); } }
      else { File x = new File(Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS), n); x.getParentFile().mkdirs(); try (OutputStream o = new FileOutputStream(x)) { o.write(d); } MediaScannerConnection.scanFile(this, new String[]{x.getPath()}, null, null); }
      ok = true; } catch (Exception e) { /* ниже сообщение */ }
      boolean r = ok; runOnUiThread(() -> { toast(r ? t("Файл сохранён в «Загрузки»: ", "Файл «Жүктеулерге» сақталды: ") + n : t("Файл не сохранён", "Файл сақталмады")); f.accept(r); });
    }).start();
    if (Build.VERSION.SDK_INT >= 29) go.run(); else ask(Manifest.permission.WRITE_EXTERNAL_STORAGE, g -> go.run());
  }

  // ---------- Просьбы страницы (most.js) ----------
  private void host(String m, JavaScriptReplyProxy r) {
    int id = 0;
    try {
      JSONObject q = new JSONObject(m), a = q.getJSONObject("a"); int i = id = q.getInt("id"); ClipboardManager c = getSystemService(ClipboardManager.class);
      switch (q.getString("m")) {
        case "copy": c.setPrimaryClip(ClipData.newPlainText("", a.getString("t"))); back(r, i, true, ""); break;
        case "paste": { CharSequence x = c.hasPrimaryClip() && c.getPrimaryClip().getItemCount() > 0 ? c.getPrimaryClip().getItemAt(0).coerceToText(this) : ""; back(r, i, true, x == null ? "" : x.toString()); break; }
        case "save": save(clean(a.getString("name")), a.optString("mime"), Base64.decode(a.getString("b64"), Base64.DEFAULT), ok -> back(r, i, ok, "")); break;
        case "print": print(web); back(r, i, true, ""); break;
        case "print2": if (pop != null) print(pop); back(r, i, true, ""); break;
        case "share": share(a); back(r, i, true, ""); break;
        default: back(r, i, false, "");
      }
    } catch (Exception e) { back(r, id, false, String.valueOf(e.getMessage())); }
  }
  private void back(JavaScriptReplyProxy r, int id, boolean ok, String v) { try { r.postMessage(new JSONObject().put("id", id).put("ok", ok).put("v", v).toString()); } catch (Exception e) { /* страница уже закрыта */ } }
  private void print(WebView w) { String n = getString(R.string.app_name); getSystemService(PrintManager.class).print(n, w.createPrintDocumentAdapter(n), new PrintAttributes.Builder().build()); }
  private void share(JSONObject a) throws Exception {
    String x = (a.optString("text") + "\n" + a.optString("url")).trim(); JSONArray f = a.optJSONArray("files"); ArrayList<Uri> l = new ArrayList<>(); String mime = "text/plain";
    for (int k = 0; f != null && k < f.length(); k++) { JSONObject o = f.getJSONObject(k); File z = out(clean(o.optString("name", "file"))); try (OutputStream s = new FileOutputStream(z)) { s.write(Base64.decode(o.getString("b64"), Base64.DEFAULT)); } l.add(give(z)); mime = o.optString("mime"); if (mime.isEmpty()) mime = "*/*"; }
    Intent i = new Intent(l.size() > 1 ? Intent.ACTION_SEND_MULTIPLE : Intent.ACTION_SEND).setType(l.size() > 1 ? "*/*" : mime).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
    if (!x.isEmpty()) i.putExtra(Intent.EXTRA_TEXT, x); if (!a.optString("title").isEmpty()) i.putExtra(Intent.EXTRA_SUBJECT, a.optString("title"));
    if (l.size() > 1) i.putParcelableArrayListExtra(Intent.EXTRA_STREAM, l); else if (l.size() == 1) i.putExtra(Intent.EXTRA_STREAM, l.get(0));
    if (!l.isEmpty()) { ClipData c = ClipData.newRawUri("", l.get(0)); for (int k = 1; k < l.size(); k++) c.addItem(new ClipData.Item(l.get(k))); i.setClipData(c); }
    startActivity(Intent.createChooser(i, null));
  }
}
