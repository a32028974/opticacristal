<?php
header("Content-Type: application/json; charset=utf-8");
header("Access-Control-Allow-Origin: *");

date_default_timezone_set("America/Argentina/Buenos_Aires");
$now = new DateTime("now");
$y = (int)$now->format("Y");
$md = $now->format("m-d");

function daysUntil($target){
  $today = new DateTime("today");
  $t = new DateTime($target->format("Y-m-d"));
  return (int)$today->diff($t)->format("%r%a");
}

function j($msg, $kind="info"){
  echo json_encode(["ok"=>true,"kind"=>$kind,"msg"=>$msg], JSON_UNESCAPED_UNICODE);
  exit;
}

// 1) Eventos cercanos
$navidad = new DateTime("$y-12-25");
$anioNuevo = new DateTime(($y+1)."-01-01");

$dn = daysUntil($navidad);
if ($dn >= 0 && $dn <= 10){
  j($dn===0 ? "¡Hoy es Navidad! 🎄" : "Faltan $dn día".($dn===1?"":"s")." para Navidad 🎄", "countdown");
}

$da = daysUntil($anioNuevo);
if ($da >= 0 && $da <= 10){
  j($da===0 ? "¡Feliz Año Nuevo! 🎆" : "Faltan $da día".($da===1?"":"s")." para Año Nuevo 🎆", "countdown");
}

// 2) Efemérides (ejemplo: mezcla AR + mundo, cortitas)
$efemerides = [
  "01-01" => "Efeméride: Comienza el año. Buen arranque 💪",
  "03-24" => "Efeméride (AR): Día Nacional de la Memoria por la Verdad y la Justicia.",
  "04-02" => "Efeméride (AR): Día del Veterano y de los Caídos en Malvinas.",
  "05-01" => "Efeméride: Día Internacional del Trabajador.",
  "05-25" => "Efeméride (AR): Revolución de Mayo 🇦🇷",
  "06-20" => "Efeméride (AR): Día de la Bandera 🇦🇷",
  "07-09" => "Efeméride (AR): Día de la Independencia 🇦🇷",
  "08-17" => "Efeméride (AR): Paso a la Inmortalidad del Gral. San Martín.",
  "10-12" => "Efeméride: Día del Respeto a la Diversidad Cultural.",
  "12-08" => "Efeméride (AR): Inmaculada Concepción de María.",
  "12-25" => "Efeméride: Navidad 🎄",
];

if (isset($efemerides[$md])) {
  j($efemerides[$md], "efemeride");
}

// 3) Estaciones (sur, aprox)
$seasons = [
  ["Verano",    new DateTime("$y-12-21")],
  ["Otoño",     new DateTime("$y-03-20")],
  ["Invierno",  new DateTime("$y-06-21")],
  ["Primavera", new DateTime("$y-09-21")],
];

$next = null;
foreach ($seasons as [$name,$date]){
  if ($date > $now) { $next = [$name,$date]; break; }
}
if (!$next) $next = ["Otoño", new DateTime(($y+1)."-03-20")];

$ds = daysUntil($next[1]);
if ($ds >= 0 && $ds <= 14){
  j("Dato: faltan $ds día".($ds===1?"":"s")." para $next[0] 🌤️", "season");
}

// 4) Dato curioso rotativo (cambia cada día)
$curios = [
  "Tip: en días nublados también necesitás protección UV 😎",
  "Dato: descansá 20 segundos cada 20 minutos mirando a lo lejos (regla 20-20-20).",
  "Tip: limpiá tus lentes con microfibra y agua tibia, evitá papel.",
  "Dato: parpadear menos frente a pantallas reseca los ojos: acordate de parpadear.",
  "Tip: si manejás de noche y ves halos, revisá el antirreflejo o la graduación.",
];

$idx = (int)$now->format("z") % count($curios);
j($curios[$idx], "curioso");
