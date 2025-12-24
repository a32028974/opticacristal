<?php
require __DIR__ . "/config.php";
header("Content-Type: application/json; charset=utf-8");
header("Access-Control-Allow-Origin: *");

if (!file_exists(WA_STORE_FILE)) {
  echo json_encode(["ok"=>true,"items"=>[]], JSON_UNESCAPED_UNICODE);
  exit;
}
$store = json_decode(file_get_contents(WA_STORE_FILE), true);
$pending = $store["pending"] ?? [];
$items = [];

if (is_array($pending)) {
  foreach ($pending as $k => $v) $items[] = $v;
  usort($items, fn($a,$b) => ($b["lastTs"] ?? 0) <=> ($a["lastTs"] ?? 0));
}
echo json_encode(["ok"=>true,"items"=>$items], JSON_UNESCAPED_UNICODE);
