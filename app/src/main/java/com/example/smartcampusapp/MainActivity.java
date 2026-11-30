package com.example.smartcampusapp;

import android.annotation.SuppressLint;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ContentValues;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Environment;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.ValueCallback;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.LinearLayout;
import android.widget.Toast;

import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;

import androidx.activity.OnBackPressedCallback;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;

/**
 * Hosts the Smart Campus app (HTML/CSS/JS bundled in assets/www) in a full-screen WebView.
 * Everything works offline except the profile photos.
 */
public class MainActivity extends AppCompatActivity {

    private static final int NAVY = Color.parseColor("#0A192F");
    private static final int LIGHT = Color.parseColor("#F8FAFC");
    private static final int WHITE = Color.WHITE;
    private static final int LOCAL_NETWORK_PERMISSION_REQUEST = 1001;
    private static final int CAMERA_PERMISSION_REQUEST = 1002;
    private static final String LOCAL_NETWORK_PERMISSION = "android.permission.ACCESS_LOCAL_NETWORK";

    private WebView webView;
    private View statusSpacer;
    private View navSpacer;
    private boolean appPageLoaded;
    private ActivityResultLauncher<Intent> filePicker;
    private ValueCallback<Uri[]> filePathCallback;
    private android.webkit.PermissionRequest pendingCameraRequest;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        filePicker = registerForActivityResult(new ActivityResultContracts.StartActivityForResult(), result -> {
            if (filePathCallback == null) return;
            Uri[] files = result.getResultCode() == RESULT_OK
                    ? WebChromeClient.FileChooserParams.parseResult(result.getResultCode(), result.getData()) : null;
            filePathCallback.onReceiveValue(files);
            filePathCallback = null;
        });
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(LIGHT);

        statusSpacer = new View(this);
        statusSpacer.setBackgroundColor(NAVY);
        root.addView(statusSpacer, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0));

        webView = new WebView(this);
        webView.setBackgroundColor(LIGHT);
        webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
        root.addView(webView, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));

        navSpacer = new View(this);
        navSpacer.setBackgroundColor(WHITE);
        root.addView(navSpacer, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0));

        setContentView(root);

        // Keep content clear of the status bar, navigation bar and keyboard.
        ViewCompat.setOnApplyWindowInsetsListener(root, (v, windowInsets) -> {
            Insets bars = windowInsets.getInsets(
                    WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout());
            Insets ime = windowInsets.getInsets(WindowInsetsCompat.Type.ime());
            setHeight(statusSpacer, bars.top);
            setHeight(navSpacer, Math.max(bars.bottom, ime.bottom));
            root.setPadding(bars.left, 0, bars.right, 0);
            return WindowInsetsCompat.CONSUMED;
        });

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setTextZoom(100);                 // ignore system font scaling so the layout stays exact
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setMediaPlaybackRequiresUserGesture(true);

        webView.setWebViewClient(new WebViewClient());
        webView.setWebChromeClient(new WebChromeClient() {
            // Lets the app scan the Lecture Pulse QR code with the camera (only after the user allows it).
            @Override
            public void onPermissionRequest(final android.webkit.PermissionRequest request) {
                boolean wantsCamera = false;
                for (String resource : request.getResources()) {
                    if (android.webkit.PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(resource)) wantsCamera = true;
                }
                if (!wantsCamera) {
                    request.deny();
                    return;
                }
                runOnUiThread(() -> {
                    if (checkSelfPermission(android.Manifest.permission.CAMERA) == android.content.pm.PackageManager.PERMISSION_GRANTED) {
                        request.grant(new String[]{android.webkit.PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                    } else {
                        if (pendingCameraRequest != null) pendingCameraRequest.deny();
                        pendingCameraRequest = request;
                        requestPermissions(new String[]{android.Manifest.permission.CAMERA}, CAMERA_PERMISSION_REQUEST);
                    }
                });
            }

            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (filePathCallback != null) filePathCallback.onReceiveValue(null);
                filePathCallback = callback;
                try {
                    filePicker.launch(params.createIntent());
                    return true;
                } catch (ActivityNotFoundException e) {
                    filePathCallback = null;
                    callback.onReceiveValue(null);
                    Toast.makeText(MainActivity.this, "No file picker is available on this device.", Toast.LENGTH_LONG).show();
                    return false;
                }
            }
        });
        webView.addJavascriptInterface(new Bridge(), "AndroidBridge");
        if (Build.VERSION.SDK_INT >= 37
                && checkSelfPermission(LOCAL_NETWORK_PERMISSION) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[]{LOCAL_NETWORK_PERMISSION}, LOCAL_NETWORK_PERMISSION_REQUEST);
        } else {
            loadAppPage();
        }

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                // Ask the app to go back one screen; leave the app if it has nowhere to go.
                webView.evaluateJavascript(
                        "(window.App && App.goBack) ? App.goBack() : false",
                        value -> {
                            if (!"true".equals(value)) {
                                finish();
                            }
                        });
            }
        });
    }

    private static void setHeight(View v, int h) {
        ViewGroup.LayoutParams lp = v.getLayoutParams();
        if (lp.height != h) {
            lp.height = h;
            v.setLayoutParams(lp);
        }
    }

    private void loadAppPage() {
        if (!appPageLoaded) {
            appPageLoaded = true;
            webView.loadUrl("file:///android_asset/www/index.html");
        }
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == CAMERA_PERMISSION_REQUEST) {
            if (pendingCameraRequest != null) {
                if (grantResults.length > 0 && grantResults[0] == android.content.pm.PackageManager.PERMISSION_GRANTED) {
                    pendingCameraRequest.grant(new String[]{android.webkit.PermissionRequest.RESOURCE_VIDEO_CAPTURE});
                } else {
                    pendingCameraRequest.deny();
                }
                pendingCameraRequest = null;
            }
            return;
        }
        if (requestCode != LOCAL_NETWORK_PERMISSION_REQUEST) return;
        if (grantResults.length > 0
                && grantResults[0] == android.content.pm.PackageManager.PERMISSION_GRANTED) {
            loadAppPage();
            return;
        }
        new AlertDialog.Builder(this)
                .setTitle("Local network access required")
                .setMessage("Smart Campus needs permission to connect to the campus server running in XAMPP on your computer.")
                .setPositiveButton("Try again", (dialog, which) ->
                        requestPermissions(new String[]{LOCAL_NETWORK_PERMISSION}, LOCAL_NETWORK_PERMISSION_REQUEST))
                .setNegativeButton("Continue offline", (dialog, which) -> loadAppPage())
                .setOnCancelListener(dialog -> loadAppPage())
                .show();
    }

    /** Called from JavaScript so the system bars match the colour at the top of each screen. */
    public class Bridge {
        @JavascriptInterface
        public void onScreenChanged(int screenId, boolean darkHeader) {
            runOnUiThread(() -> {
                statusSpacer.setBackgroundColor(darkHeader ? NAVY : LIGHT);
                boolean noBottomNav = screenId == 0 || screenId == 47 || screenId == 48
                        || screenId == 49 || screenId == 50 || screenId == 51
                        || screenId == 54 || screenId == 55;
                navSpacer.setBackgroundColor(noBottomNav ? (screenId == 0 || screenId == 47 ? NAVY : LIGHT) : WHITE);
                boolean darkTop = darkHeader;
                boolean darkBottom = noBottomNav && (screenId == 0 || screenId == 47);
                var controller = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
                controller.setAppearanceLightStatusBars(!darkTop);
                controller.setAppearanceLightNavigationBars(!darkBottom);
            });
        }

        @JavascriptInterface
        public void downloadFile(String address, String token) {
            runOnUiThread(() -> Toast.makeText(MainActivity.this, "Downloading file...", Toast.LENGTH_SHORT).show());
            new Thread(() -> {
                Uri savedUri = null;
                HttpURLConnection connection = null;
                try {
                    Uri requestUri = Uri.parse(address);
                    String scheme = requestUri.getScheme();
                    String path = requestUri.getPath();
                    if (requestUri.getUserInfo() != null || path == null || !path.contains("/index.php/files/")
                            || !("http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme))) {
                        throw new IOException("Invalid download address.");
                    }
                    connection = (HttpURLConnection) new URL(address).openConnection();
                    connection.setConnectTimeout(15000);
                    connection.setReadTimeout(30000);
                    connection.setRequestProperty("Authorization", "Bearer " + token);
                    connection.setRequestProperty("X-Auth-Token", token);
                    if (connection.getResponseCode() != HttpURLConnection.HTTP_OK) {
                        throw new IOException("Download request failed: " + connection.getResponseCode());
                    }
                    String disposition = connection.getHeaderField("Content-Disposition");
                    String fileName = disposition != null && disposition.matches("(?i).*filename=\"[^\"]+\".*")
                            ? disposition.replaceFirst("(?i).*filename=\"([^\"]+)\".*", "$1") : "campus-file";
                    fileName = fileName.replaceAll("[^A-Za-z0-9._ -]", "_");
                    String mimeType = connection.getContentType();
                    OutputStream output;
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                        ContentValues values = new ContentValues();
                        values.put(MediaStore.Downloads.DISPLAY_NAME, fileName);
                        values.put(MediaStore.Downloads.MIME_TYPE, mimeType == null ? "application/octet-stream" : mimeType);
                        values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS + "/Smart Campus");
                        savedUri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                        if (savedUri == null) throw new IOException("Unable to create the downloaded file.");
                        output = getContentResolver().openOutputStream(savedUri);
                    } else {
                        File directory = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                        if (directory == null || (!directory.isDirectory() && !directory.mkdirs())) {
                            throw new IOException("Unable to create the downloads folder.");
                        }
                        output = new java.io.FileOutputStream(new File(directory, fileName));
                    }
                    if (output == null) throw new IOException("Unable to write the downloaded file.");
                    try (InputStream input = connection.getInputStream(); OutputStream closeable = output) {
                        byte[] buffer = new byte[8192];
                        int total = 0;
                        int count;
                        while ((count = input.read(buffer)) != -1) {
                            total += count;
                            if (total > 10 * 1024 * 1024) throw new IOException("The file exceeds the 10 MB limit.");
                            closeable.write(buffer, 0, count);
                        }
                    }
                    runOnUiThread(() -> Toast.makeText(MainActivity.this, "Saved to Downloads/Smart Campus", Toast.LENGTH_LONG).show());
                } catch (IOException | SecurityException e) {
                    if (savedUri != null) getContentResolver().delete(savedUri, null, null);
                    android.util.Log.e("SmartCampus", "Could not download file", e);
                    runOnUiThread(() -> Toast.makeText(MainActivity.this, e.getMessage() == null
                            ? "Could not download the file." : e.getMessage(), Toast.LENGTH_LONG).show());
                } finally {
                    if (connection != null) connection.disconnect();
                }
            }).start();
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.destroy();
        }
        super.onDestroy();
    }
}
