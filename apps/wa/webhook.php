<?php
// /apps/wa/webhook.php
require __DIR__ . "/config.php";

// 1) Verificación (Meta challenge)
if ($_SERVER["REQUEST_METHOD"] === "GET") {
  $mode = $_GET["hub.mode"] ?? $_GET["hub_mode"] ?? "";
  $token = $_GET["hub.verify_token"] ?? $_GET["hub_verify_token"] ?? "";
  $challenge = $_GET["hub.challenge"] ?? $_GET["hub_challenge"] ?? "";

  if ($mode === "subscribe" && $token === WA_VERIFY_TOKEN) {
    header("Content-Type: text/plain; charset=utf-8");
    echo $challenge;
    exit;
  }

  http_response_code(403);
  echo "Forbidden";
  exit;
}

// 2) Recepción de mensajes
$raw = file_get_contents("php://input");
$payload = json_decode($raw, true);

// init store
if (!file_exists(WA_STORE_FILE)) {
  file_put_contents(WA_STORE_FILE, json_encode(["pending" => [], "last" => time()], JSON_UNESCAPED_UNICODE));
}
$store = json_decode(file_get_contents(WA_STORE_FILE), true);
if (!is_array($store)) $store = ["pending" => [], "last" => time()];

function upsertPending(&$store, $from, $text, $ts) {
  $key = preg_replace("/\D+/", "", (string)$from);
  if (!$key) return;

  $store["pending"][$key] = [
    "from" => $key,
    "lastText" => mb_substr((string)$text, 0, 220),
    "lastTs" => (int)$ts
  ];
}

try {
  $entries = $payload["entry"] ?? [];
  foreach ($entries as $entry) {
    $changes = $entry["changes"] ?? [];
    foreach ($changes as $ch) {
      $value = $ch["value"] ?? [];
      $messages = $value["messages"] ?? [];

      foreach ($messages as $m) {
        $from = $m["from"] ?? "";
        $ts = $m["timestamp"] ?? time();
        $type = $m["type"] ?? "";
        $text = "";

        if ($type === "text") {
          $text = $m["text"]["body"] ?? "";
        } else {
          $text = "[mensaje $type]";
        }

        if ($from) upsertPending($store, $from, $text, $ts);
      }
    }
  }
} catch (Throwable $e) {
  // No rompemos webhook
}

$store["last"] = time();
file_put_contents(WA_STORE_FILE, json_encode($store, JSON_UNESCAPED_UNICODE));

header("Content-Type: application/json; charset=utf-8");
echo json_encode(["ok" => true]);
