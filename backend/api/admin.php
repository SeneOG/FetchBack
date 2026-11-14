<?php

header("Content-Type: application/json; charset=utf-8");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");

require_once "../config/database.php";
require_once "../config/env.php";

function require_admin(): void
{
    $expectedUser = getenv("FETCHBACK_ADMIN_USER");
    $expectedPassword = getenv("FETCHBACK_ADMIN_PASSWORD");

    if (!$expectedUser || !$expectedPassword) {
        http_response_code(500);
        echo json_encode(["detail" => "Admin credentials are not configured"]);
        exit;
    }

    if (
        !isset($_SERVER["PHP_AUTH_USER"], $_SERVER["PHP_AUTH_PW"]) ||
        !hash_equals($expectedUser, $_SERVER["PHP_AUTH_USER"]) ||
        !hash_equals($expectedPassword, $_SERVER["PHP_AUTH_PW"])
    ) {
        header('WWW-Authenticate: Basic realm="FetchBack admin"');
        http_response_code(401);
        echo json_encode(["detail" => "Admin authentication required"]);
        exit;
    }
}

function notice_payload(array $row): array
{
    return [
        "id" => (string)$row["id"],
        "title" => $row["title"],
        "status" => $row["status"],
        "category" => $row["category"],
        "description" => $row["description"],
        "location" => $row["location"],
        "incidentDate" => $row["incidentDate"],
        "contactPhone" => $row["contactPhone"],
        "image" => $row["image"],
        "createdAt" => date("c", strtotime($row["createdAt"])),
        "resolved" => isset($row["resolved"]) && (bool)$row["resolved"]
    ];
}

require_admin();

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(204);
    exit;
}

$method = $_SERVER["REQUEST_METHOD"];
$data = json_decode(file_get_contents("php://input"), true) ?: [];
$action = $data["action"] ?? "";
$id = filter_var($data["id"] ?? null, FILTER_VALIDATE_INT);

if ($method === "GET") {
    $requests = [];
    $result = $conn->query("SELECT * FROM notice_requests ORDER BY createdAt ASC");
    $noticeResult = $conn->query("SELECT * FROM notices ORDER BY createdAt DESC");

    if (!$result || !$noticeResult) {
        http_response_code(500);
        echo json_encode(["detail" => "Could not load admin notices"]);
        exit;
    }

    while ($row = $result->fetch_assoc()) {
        $requests[] = notice_payload($row);
    }

    $notices = [];
    while ($row = $noticeResult->fetch_assoc()) {
        $notices[] = notice_payload($row);
    }

    echo json_encode(["requests" => $requests, "notices" => $notices]);
    exit;
}

if ($method !== "POST" || !$id) {
    http_response_code(400);
    echo json_encode(["detail" => "A valid action and notice ID are required"]);
    exit;
}

if ($action === "approve") {
    $conn->begin_transaction();
    try {
        $select = $conn->prepare("SELECT title, status, category, description, location, incidentDate, contactPhone, image FROM notice_requests WHERE id = ? FOR UPDATE");
        $select->bind_param("i", $id);
        $select->execute();
        $request = $select->get_result()->fetch_assoc();

        if (!$request) {
            throw new RuntimeException("Notice request not found");
        }

        $insert = $conn->prepare("INSERT INTO notices (title, status, category, description, location, incidentDate, contactPhone, image) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
        $insert->bind_param("ssssssss", $request["title"], $request["status"], $request["category"], $request["description"], $request["location"], $request["incidentDate"], $request["contactPhone"], $request["image"]);
        $insert->execute();

        $delete = $conn->prepare("DELETE FROM notice_requests WHERE id = ?");
        $delete->bind_param("i", $id);
        $delete->execute();
        $conn->commit();
        echo json_encode(["message" => "Notice approved"]);
    } catch (Throwable $error) {
        $conn->rollback();
        http_response_code($error instanceof RuntimeException ? 404 : 500);
        echo json_encode(["detail" => $error->getMessage()]);
    }
    exit;
}

if ($action === "resolve") {
    $statement = $conn->prepare("UPDATE notices SET resolved = TRUE WHERE id = ?");
    $statement->bind_param("i", $id);
    $statement->execute();
    echo json_encode(["message" => "Notice marked as resolved"]);
    exit;
}

if ($action === "delete-resolved") {
    $statement = $conn->prepare("DELETE FROM notices WHERE id = ? AND resolved = TRUE");
    $statement->bind_param("i", $id);
    $statement->execute();
    if ($statement->affected_rows === 0) {
        http_response_code(409);
        echo json_encode(["detail" => "Only resolved notices can be removed"]);
        exit;
    }
    echo json_encode(["message" => "Resolved notice removed"]);
    exit;
}

http_response_code(400);
echo json_encode(["detail" => "Unsupported admin action"]);
