
<?php

header("Content-Type: application/json; charset=utf-8");

require_once __DIR__ . "/env.php";

if (!class_exists("mysqli")) {
    http_response_code(500);
    echo json_encode(["detail" => "The PHP mysqli extension is required"]);
    exit;
}

$host = getenv("FETCHBACK_DB_HOST") ?: "127.0.0.1";
$username = getenv("FETCHBACK_DB_USER") ?: "root";
$password = getenv("FETCHBACK_DB_PASSWORD") ?: "";
$database = getenv("FETCHBACK_DB_NAME") ?: "fetchback";

$conn = new mysqli($host, $username, $password, $database);

if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode(["detail" => "Database connection failed"]);
    exit;
}

$conn->set_charset("utf8mb4");

?>
