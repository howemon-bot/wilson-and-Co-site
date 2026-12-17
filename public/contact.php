<?php
// Contact form: emails each enquiry to hola@. Nothing is stored here.
declare(strict_types=1);
const TO = 'hola@wilsonandco.es';

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function reply(int $code, bool $ok): void {
    http_response_code($code);
    echo json_encode(['ok' => $ok]);
    exit;
}
function field(string $key, int $max, bool $oneLine = true): string {
    $v = $_POST[$key] ?? '';
    if (!is_string($v) || !preg_match('//u', $v)) reply(400, false);
    $v = preg_replace($oneLine ? '/[\x00-\x1F\x7F]+/u' : '/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]+/u', ' ', $v);
    $v = trim($v);
    if (strlen($v) > $max * 4) reply(400, false);
    return $v;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') reply(405, false);
// Only from our own pages.
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
if ($origin !== '' && !in_array(parse_url($origin, PHP_URL_HOST), ['wilsonandco.es', 'www.wilsonandco.es'], true)) reply(403, false);
// Robots fill in the hidden field: say yes and drop it.
if (field('website', 200) !== '') reply(200, true);

$name = field('name', 100);
$email = field('email', 200);
$area = field('area', 100);
$message = field('message', 4000, false);
$lang = field('lang', 5) === 'es' ? 'Spanish' : 'English';
if ($name === '' || $message === '' || !filter_var($email, FILTER_VALIDATE_EMAIL)) reply(400, false);

// At most 5 messages an hour from one connection. The address is kept only as a hash.
$log = sys_get_temp_dir() . '/wco-' . hash('sha256', __DIR__ . ($_SERVER['REMOTE_ADDR'] ?? ''));
$recent = array_filter(explode("\n", (string) @file_get_contents($log)), fn($t) => (int) $t > time() - 3600);
if (count($recent) >= 5) reply(429, false);

$body = "Name: $name\nEmail: $email\nArea: " . ($area !== '' ? $area : '-') . "\nWebsite language: $lang\n\n$message\n";
$headers = [
    'From' => 'Wilson & Co website <' . TO . '>',
    'Reply-To' => $email,
    'MIME-Version' => '1.0',
    'Content-Type' => 'text/plain; charset=utf-8',
    'Content-Transfer-Encoding' => 'base64',
];
$subject = '=?UTF-8?B?' . base64_encode('Website enquiry') . '?=';
$sent = mail(TO, $subject, chunk_split(base64_encode($body)), $headers, '-f' . TO);
if ($sent) @file_put_contents($log, implode("\n", [...$recent, time()]), LOCK_EX);
reply($sent ? 200 : 500, $sent);
