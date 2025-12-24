<?php
require __DIR__ . "/config.php";
header("Content-Type: application/json; charset=utf-8");
header("Access-Control-Allow-Origin: *");

$phone = preg_replace("/\D+/", "", $_GET["phone"] ?? "");
if (!$phone) { echo json_encode(["ok"=>false,"error"=>"phone requerido"]); exit; }

if (!file_exists(WA_STORE_FILE)) {
  echo json_encode(["ok"=>true]); exit;
}

$store = json_decode(file_get_contents(WA_STORE_FILE), true);
if (!is_array($store)) $store = ["pending"=>[]];

unset($store["pending"][$phone]);

file_put_contents(WA_STORE_FILE, json_encode($store, JSON_UNESCAPED_UNICODE));
echo json_encode(["ok"=>true], JSON_UNESCAPED_UNICODE);
