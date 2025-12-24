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

/*************************************************
 * 1) Eventos cercanos (countdown)
 *************************************************/
$navidad  = new DateTime("$y-12-25");
$anioNuevo = new DateTime(($y+1)."-01-01");

$dn = daysUntil($navidad);
if ($dn >= 0 && $dn <= 10){
  j($dn===0 ? "¡Hoy es Navidad! 🎄" : "Faltan $dn día".($dn===1?"":"s")." para Navidad 🎄", "countdown");
}

$da = daysUntil($anioNuevo);
if ($da >= 0 && $da <= 10){
  j($da===0 ? "¡Feliz Año Nuevo! 🎆" : "Faltan $da día".($da===1?"":"s")." para Año Nuevo 🎆", "countdown");
}

/*************************************************
 * 2) Efemérides (AR + mundo)
 *************************************************/
$efemerides = [
  // --- Base que ya tenías ---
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

  // --- Nuevas (2–3 por mes aprox, útiles para Óptica) ---
  "01-10" => "Efeméride: Día Mundial de las Personas con Discapacidad Visual.",
  "01-21" => "Efeméride: Día del Abrazo 🤗",

  "02-11" => "Efeméride: Día Internacional de la Mujer y la Niña en la Ciencia.",
  "02-14" => "Efeméride: San Valentín 💙",

  "03-12" => "Efeméride: Día Mundial del Glaucoma 👁️",
  "03-14" => "Efeméride: Día Mundial del Sueño 😴",
  "03-27" => "Efeméride: Día Mundial del Teatro 🎭",

  "04-07" => "Efeméride: Día Mundial de la Salud 🩺",
  "04-22" => "Efeméride: Día de la Tierra 🌎",

  "05-10" => "Efeméride: Día Mundial del Lupus.",
  "05-17" => "Efeméride: Día Mundial del Reciclaje ♻️",
  // 05-25 ya estaba

  "06-06" => "Efeméride: Día Mundial del Paciente Trasplantado.",
  "06-14" => "Efeméride: Día Mundial del Donante de Sangre 🩸",
  // 06-20 ya estaba

  "07-10" => "Efeméride: Día Nacional del Comercio 🏪",
  "07-25" => "Efeméride: Día del Oftalmólogo 👓",

  "08-21" => "Efeméride: Día Internacional del Alzheimer.",
  "08-23" => "Efeméride: Día del Lector 📚",

  "09-07" => "Efeméride: Día Mundial de la Conciencia del Estrés.",
  "09-21" => "Efeméride: Día del Estudiante / Primavera 🌸",
  "09-29" => "Efeméride: Día Mundial del Corazón ❤️",

  "10-10" => "Efeméride: Día Mundial de la Salud Mental 🧠",
  "10-15" => "Efeméride: Día Mundial del Lavado de Manos 🧼",
  "10-16" => "Efeméride: Día Mundial de la Alimentación 🍎",

  "11-14" => "Efeméride: Día Mundial de la Diabetes 🩺",
  "11-20" => "Efeméride: Día Universal del Niño 👧🧒",

  "12-01" => "Efeméride: Día Mundial de la Lucha contra el VIH/SIDA.",
  "12-03" => "Efeméride: Día Internacional de las Personas con Discapacidad."
];

if (isset($efemerides[$md])) {
  j($efemerides[$md], "efemeride");
}

/*************************************************
 * 3) Estaciones (sur, aprox)
 *************************************************/
$seasons = [
  ["Verano",    new DateTime("$y-12-21")],
  ["Otoño",     new DateTime("$y-03-20")],
  ["Invierno",  new DateTime("$y-06-21")],
  ["Primavera", new DateTime("$y-09-21")],
];

$next = null;
foreach ($seasons as $pair){
  $name = $pair[0];
  $date = $pair[1];
  if ($date > $now) { $next = [$name,$date]; break; }
}
if (!$next) $next = ["Otoño", new DateTime(($y+1)."-03-20")];

$ds = daysUntil($next[1]);
if ($ds >= 0 && $ds <= 14){
  j("Dato: faltan $ds día".($ds===1?"":"s")." para {$next[0]} 🌤️", "season");
}

/*************************************************
 * 4) Dato curioso rotativo (cambia cada día)
 *************************************************/
$curios = [
  "Tip: en días nublados también necesitás protección UV 😎",
  "Dato: descansá 20 segundos cada 20 minutos mirando a lo lejos (regla 20-20-20).",
  "Tip: limpiá tus lentes con microfibra y agua tibia, evitá papel.",
  "Dato: parpadear menos frente a pantallas reseca los ojos: acordate de parpadear.",
  "Tip: si manejás de noche y ves halos, revisá el antirreflejo o la graduación.",
];

$idx = (int)$now->format("z") % count($curios);
j($curios[$idx], "curioso");