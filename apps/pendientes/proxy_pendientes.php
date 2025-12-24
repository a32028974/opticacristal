<?php
header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
header('Pragma: no-cache');

$APPS_SCRIPT = 'https://script.google.com/macros/s/AKfycbxHXM8PwjG9TLrY7HcfeIRIXeq-zIUJZjLQGLSg72-gqIvjgsv-TFBiWG3IMhJ6t_CbBQ/exec';

$action = $_GET['action'] ?? 'tablero';
$q      = $_GET['q'] ?? '';
$limit  = $_GET['limit'] ?? '';
$ts     = $_GET['_ts'] ?? '';

$params = ['action' => $action];
if ($q !== '')     $params['q'] = $q;
if ($limit !== '') $params['limit'] = $limit;
if ($ts !== '')    $params['_ts'] = $ts;

$url = $APPS_SCRIPT . '?' . http_build_query($params);

$ctx = stream_context_create([
  'http' => [
    'method'  => 'GET',
    'timeout' => 25,
    'header'  => "User-Agent: OpticaCristalProxy/1.0\r\n"
  ]
]);

$out = @file_get_contents($url, false, $ctx);
$statusLine = $http_response_header[0] ?? '';
$code = 0;
if (preg_match('#HTTP/\S+\s(\d{3})#', $statusLine, $m)) $code = intval($m[1]);

if ($out === false) {
  header('Content-Type: application/json; charset=utf-8');
  http_response_code(502);
  echo json_encode([
    'ok' => false,
    'error' => 'proxy_fetch_failed',
    'status' => $code,
    'statusLine' => $statusLine,
    'url' => $url
  ], JSON_UNESCAPED_UNICODE);
  exit;
}

$trim = ltrim($out);
$isJson = strlen($trim) && ($trim[0] === '{' || $trim[0] === '[');

if ($isJson) {
  header('Content-Type: application/json; charset=utf-8');
  echo $out;
  exit;
}

/* DEBUG: si NO es JSON, devolvemos HTML para ver qué dice Google */
header('Content-Type: text/html; charset=utf-8');
echo "<h3>Proxy Debug</h3>";
echo "<p><b>Status:</b> " . htmlspecialchars($statusLine) . "</p>";
echo "<p><b>URL:</b> " . htmlspecialchars($url) . "</p>";
echo "<hr>";
echo $out;