package app.lunex

import android.Manifest
import android.content.Intent
import android.graphics.Color as AndroidColor
import android.net.Uri
import android.os.Handler
import android.os.Looper
import android.webkit.ConsoleMessage
import android.webkit.PermissionRequest
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.compose.BackHandler
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.MoreVert
import androidx.compose.material.icons.filled.Refresh
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.viewinterop.AndroidView
import androidx.core.content.ContextCompat
import org.json.JSONObject

@Composable
internal fun LunexCloudScreen(
    serverUrl: String,
    accessToken: String,
    displayName: String,
    onOpenLocalNode: () -> Unit,
    onOpenNativeClient: () -> Unit,
    onChangeServer: () -> Unit,
    onTokenChanged: (String, String) -> Unit,
    onLogout: () -> Unit
) {
    val context = LocalContext.current
    val currentOnTokenChanged by rememberUpdatedState(onTokenChanged)
    val currentOnLogout by rememberUpdatedState(onLogout)
    val mainHandler = remember { Handler(Looper.getMainLooper()) }
    val normalizedUrl = remember(serverUrl) {
        val raw = serverUrl.trim().trimEnd('/')
        if (raw.startsWith("https://") || raw.startsWith("http://")) "$raw/" else ""
    }
    val trustedHost = remember(normalizedUrl) { Uri.parse(normalizedUrl).host }

    var webView by remember { mutableStateOf<WebView?>(null) }
    var sessionSeeded by remember(normalizedUrl, accessToken) { mutableStateOf(accessToken.isBlank()) }
    var pageLoading by remember { mutableStateOf(true) }
    var pageError by remember { mutableStateOf("") }
    var canGoBack by remember { mutableStateOf(false) }
    var menuExpanded by remember { mutableStateOf(false) }
    var pendingFileCallback by remember { mutableStateOf<ValueCallback<Array<Uri>>?>(null) }
    var pendingMediaRequest by remember { mutableStateOf<PermissionRequest?>(null) }

    fun requiredAndroidPermissions(resources: Array<String>): List<String> = buildList {
        if (PermissionRequest.RESOURCE_AUDIO_CAPTURE in resources) add(Manifest.permission.RECORD_AUDIO)
        if (PermissionRequest.RESOURCE_VIDEO_CAPTURE in resources) add(Manifest.permission.CAMERA)
    }

    val filePicker = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        pendingFileCallback?.onReceiveValue(uri?.let { arrayOf(it) })
        pendingFileCallback = null
    }

    val mediaPermissionLauncher = rememberLauncherForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) {
        val request = pendingMediaRequest
        pendingMediaRequest = null
        if (request != null) {
            val allowedResources = request.resources.all {
                it == PermissionRequest.RESOURCE_AUDIO_CAPTURE || it == PermissionRequest.RESOURCE_VIDEO_CAPTURE
            }
            val permissionsGranted = requiredAndroidPermissions(request.resources).all {
                ContextCompat.checkSelfPermission(context, it) == android.content.pm.PackageManager.PERMISSION_GRANTED
            }
            if (allowedResources && permissionsGranted) request.grant(request.resources) else request.deny()
        }
    }

    fun syncNativeSession(view: WebView) {
        if (accessToken.isBlank() || sessionSeeded) return
        sessionSeeded = true
        val safeToken = JSONObject.quote(accessToken)
        val script = """
            (function() {
              const token = $safeToken;
              if (!localStorage.getItem('lunex-token')) {
                localStorage.setItem('lunex-token', token);
                window.location.reload();
              }
            })();
        """.trimIndent()
        view.evaluateJavascript(script, null)
    }

    BackHandler(enabled = canGoBack) {
        webView?.goBack()
        canGoBack = webView?.canGoBack() == true
    }

    Column(Modifier.fillMaxSize()) {
        Row(
            Modifier.fillMaxWidth().padding(horizontal = 14.dp, vertical = 7.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp)
        ) {
            Column(Modifier.weight(1f)) {
                Text("LUNEX", fontSize = 18.sp, fontWeight = FontWeight.Black, color = MaterialTheme.colorScheme.primary)
                if (!pageLoading && pageError.isBlank()) Text("Мессенджер открыт", modifier = Modifier.testTag("cloud-page-loaded"), fontSize = 10.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                if (displayName.isNotBlank()) {
                    Text(displayName, fontSize = 11.sp, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
            IconButton(onClick = { webView?.reload() }) {
                Icon(Icons.Default.Refresh, contentDescription = "Обновить")
            }
            Box {
                IconButton(onClick = { menuExpanded = true }, modifier = Modifier.testTag("web-menu")) {
                    Icon(Icons.Default.MoreVert, contentDescription = "Меню приложения")
                }
                DropdownMenu(expanded = menuExpanded, onDismissRequest = { menuExpanded = false }) {
                    DropdownMenuItem(
                        text = { Text("Локальный узел") },
                        onClick = { menuExpanded = false; onOpenLocalNode() }
                    )
                    DropdownMenuItem(
                        text = { Text("Адрес сервера") },
                        onClick = { menuExpanded = false; onChangeServer() }
                    )
                    if (app.lunex.BuildConfig.DEBUG) {
                        DropdownMenuItem(
                            text = { Text("Нативный тестовый клиент") },
                            modifier = Modifier.testTag("open-native-client"),
                            onClick = { menuExpanded = false; onOpenNativeClient() }
                        )
                    }
                }
            }
        }

        Box(Modifier.weight(1f).fillMaxWidth()) {
            if (normalizedUrl.isNotBlank()) {
                AndroidView(
                    modifier = Modifier.fillMaxSize().testTag("lunex-webview"),
                    factory = { viewContext ->
                        WebView(viewContext).apply {
                            setBackgroundColor(AndroidColor.rgb(16, 12, 25))
                            settings.javaScriptEnabled = true
                            settings.domStorageEnabled = true
                            settings.mediaPlaybackRequiresUserGesture = false
                            settings.javaScriptCanOpenWindowsAutomatically = false
                            settings.setSupportMultipleWindows(false)
                            settings.allowFileAccess = false
                            settings.allowContentAccess = true
                            settings.loadsImagesAutomatically = true

                            addJavascriptInterface(object {
                                @android.webkit.JavascriptInterface
                                fun updateSession(token: String, name: String) {
                                    if (token.isBlank() || token.length > 4096) return
                                    mainHandler.post { currentOnTokenChanged(token, name.take(32)) }
                                }

                                @android.webkit.JavascriptInterface
                                fun logout() {
                                    mainHandler.post { currentOnLogout() }
                                }
                            }, "LunexAndroid")

                            webViewClient = object : WebViewClient() {
                                override fun onPageStarted(view: WebView?, url: String?, favicon: android.graphics.Bitmap?) {
                                    pageLoading = true
                                    pageError = ""
                                }

                                override fun onPageFinished(view: WebView?, url: String?) {
                                    pageLoading = false
                                    canGoBack = view?.canGoBack() == true
                                    view?.let(::syncNativeSession)
                                }

                                override fun onReceivedError(
                                    view: WebView?,
                                    request: WebResourceRequest?,
                                    error: WebResourceError?
                                ) {
                                    if (request?.isForMainFrame == true) {
                                        pageLoading = false
                                        pageError = error?.description?.toString() ?: "Не удалось подключиться к серверу."
                                    }
                                }

                                override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                                    val uri = request?.url ?: return false
                                    if (uri.host == trustedHost) return false
                                    if (uri.scheme == "mailto" || uri.scheme == "tel" || uri.scheme == "https" || uri.scheme == "http") {
                                        runCatching { viewContext.startActivity(Intent(Intent.ACTION_VIEW, uri)) }
                                        return true
                                    }
                                    return true
                                }
                            }

                            webChromeClient = object : WebChromeClient() {
                                override fun onPermissionRequest(request: PermissionRequest?) {
                                    if (request == null) return
                                    mainHandler.post {
                                        val originHost = request.origin?.host
                                        val allowedResources = request.resources.all {
                                            it == PermissionRequest.RESOURCE_AUDIO_CAPTURE || it == PermissionRequest.RESOURCE_VIDEO_CAPTURE
                                        }
                                        if (originHost != trustedHost || !allowedResources) {
                                            request.deny()
                                            return@post
                                        }
                                        val required = requiredAndroidPermissions(request.resources)
                                        if (required.isEmpty()) {
                                            request.deny()
                                            return@post
                                        }
                                        val missing = required.filter {
                                            ContextCompat.checkSelfPermission(context, it) != android.content.pm.PackageManager.PERMISSION_GRANTED
                                        }
                                        if (missing.isEmpty()) request.grant(request.resources)
                                        else {
                                            pendingMediaRequest?.deny()
                                            pendingMediaRequest = request
                                            mediaPermissionLauncher.launch(missing.toTypedArray())
                                        }
                                    }
                                }

                                override fun onShowFileChooser(
                                    view: WebView?,
                                    filePathCallback: ValueCallback<Array<Uri>>?,
                                    fileChooserParams: FileChooserParams?
                                ): Boolean {
                                    pendingFileCallback?.onReceiveValue(null)
                                    pendingFileCallback = filePathCallback
                                    val accepted = fileChooserParams?.acceptTypes
                                        ?.flatMap { it.split(',') }
                                        ?.map { it.trim() }
                                        ?.filter { it.isNotBlank() && !it.startsWith(".") }
                                        ?.distinct()
                                        ?.toTypedArray()
                                        ?.takeIf { it.isNotEmpty() } ?: arrayOf("*/*")
                                    filePicker.launch(accepted)
                                    return true
                                }

                                override fun onConsoleMessage(consoleMessage: ConsoleMessage?): Boolean = false
                            }

                            setDownloadListener { url, _, _, _, _ ->
                                runCatching { viewContext.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(url))) }
                            }
                            loadUrl(normalizedUrl)
                        }.also { webView = it }
                    },
                    update = { view ->
                        val currentHost = runCatching { Uri.parse(view.url).host }.getOrNull()
                        if (currentHost != trustedHost) {
                            pageLoading = true
                            pageError = ""
                            view.loadUrl(normalizedUrl)
                        } else {
                            syncNativeSession(view)
                        }
                    }
                )
            } else {
                Column(
                    Modifier.fillMaxSize().padding(24.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center
                ) {
                    Text("Укажи корректный адрес сервера (http:// или https://).")
                    TextButton(onClick = onChangeServer) { Text("Настроить сервер") }
                }
            }

            if (pageError.isNotBlank()) {
                Surface(
                    Modifier.fillMaxSize(),
                    color = MaterialTheme.colorScheme.background.copy(alpha = 0.96f)
                ) {
                    Column(
                        Modifier.fillMaxSize().padding(24.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.Center
                    ) {
                        Text("Не удалось открыть Lunex", fontWeight = FontWeight.Bold)
                        Text(pageError, modifier = Modifier.padding(vertical = 10.dp), color = MaterialTheme.colorScheme.onSurfaceVariant)
                        TextButton(onClick = { pageError = ""; pageLoading = true; webView?.reload() }) { Text("Повторить") }
                        TextButton(onClick = onChangeServer) { Text("Сменить адрес сервера") }
                    }
                }
            }

            if (pageLoading && pageError.isBlank()) {
                LinearProgressIndicator(Modifier.fillMaxWidth().align(Alignment.TopCenter))
            }
        }
    }

    DisposableEffect(Unit) {
        onDispose {
            pendingFileCallback?.onReceiveValue(null)
            pendingMediaRequest?.deny()
            webView?.apply {
                stopLoading()
                loadUrl("about:blank")
                removeAllViews()
                destroy()
            }
            webView = null
        }
    }
}
