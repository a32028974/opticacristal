<?php
// /apps/wa/pending.php
require __DIR__ . "/config.php";

header("Content-Type: application/json; charset=utf-8");
header("Access-Control-Allow-Origin: *");

if (!file_exists(WA_STORE_FILE)) {
  echo json_encode(["ok" => true, "count" => 0], JSON_UNESCAPED_UNICODE);
  exit;
}

$store = json_decode(file_get_contents(WA_STORE_FILE), true);
$pending = $store["pending"] ?? [];
$count = is_array($pending) ? count($pending) : 0;

echo json_encode(["ok" => true, "count" => $count], JSON_UNESCAPED_UNICODE);
