
<?php

header("Content-Type: application/json; charset=utf-8");
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");

require_once "../config/database.php";

$method = $_SERVER["REQUEST_METHOD"];

if ($method === "OPTIONS") {
    http_response_code(204);
    exit;
}

if ($method === "GET") {

    $sql = "SELECT * FROM notices ORDER BY createdAt DESC";
    $result = $conn->query($sql);

    if (!$result) {
        http_response_code(500);
        echo json_encode(["detail" => "Could not load notices"]);
        exit;
    }

    $notices = [];

    while ($row = $result->fetch_assoc()) {

        $notices[] = [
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
            "resolved" => (bool)$row["resolved"]
        ];
    }

    echo json_encode($notices);

}

elseif ($method === "POST") {

    $data = json_decode(file_get_contents("php://input"), true);

    if (!is_array($data)) {
        http_response_code(400);
        echo json_encode(["detail" => "Invalid data"]);
        exit;
    }

    $title = trim($data["title"] ?? "");
    $status = $data["status"] ?? "";
    $category = $data["category"] ?? "";
    $description = trim($data["description"] ?? "");
    $location = trim($data["location"] ?? "");
    $incidentDate = $data["incidentDate"] ?? "";
    $contactPhone = trim($data["contactPhone"] ?? "");
    $image = $data["image"] ?? null;

    $categories = [
        "Personal Accessories",
        "Electronics",
        "Documents",
        "Keys",
        "Clothing",
        "Other"
    ];

    if (
        $title == "" ||
        !in_array($status, ["lost", "found"]) ||
        !in_array($category, $categories) ||
        $description == "" ||
        $location == "" ||
        $contactPhone == "" ||
        !preg_match('/^07\d{8}$/', $contactPhone) ||
        !preg_match("/^\d{4}-\d{2}-\d{2}$/", $incidentDate)
    ) {
        http_response_code(400);
        echo json_encode(["detail" => "Please enter valid notice details"]);
        exit;
    }

    $date = DateTime::createFromFormat("!Y-m-d", $incidentDate);

    if (!$date || $date->format("Y-m-d") !== $incidentDate || $incidentDate > date("Y-m-d")) {
        http_response_code(400);
        echo json_encode(["detail" => "Invalid incident date"]);
        exit;
    }

    if (
        strlen($title) > 80 ||
        strlen($description) > 500 ||
        strlen($location) > 100 ||
        strlen($contactPhone) !== 10
    ) {
        http_response_code(400);
        echo json_encode(["detail" => "Input is too long"]);
        exit;
    }

    if ($image !== null) {

        if (!is_string($image) || strlen($image) > 3000000 ||
            !preg_match('/^data:image\/(jpeg|png|webp);base64,/', $image)) {
            http_response_code(400);
            echo json_encode(["detail" => "Invalid image"]);
            exit;
        }

        $parts = explode(",", $image, 2);
        $decodedImage = base64_decode($parts[1], true);

        if ($decodedImage === false || strlen($decodedImage) > 2 * 1024 * 1024) {
            http_response_code(400);
            echo json_encode(["detail" => "Image must be under 2 MB"]);
            exit;
        }

        $imageInfo = getimagesizefromstring($decodedImage);

        if (!$imageInfo ||
            !in_array($imageInfo["mime"], ["image/jpeg", "image/png", "image/webp"])) {
            http_response_code(400);
            echo json_encode(["detail" => "Invalid image file"]);
            exit;
        }
    }

    $sql = "INSERT INTO notice_requests
    (title, status, category, description, location, incidentDate, contactPhone, image)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)";

    $stmt = $conn->prepare($sql);

    $stmt->bind_param(
        "ssssssss",
        $title,
        $status,
        $category,
        $description,
        $location,
        $incidentDate,
        $contactPhone,
        $image
    );

    if ($stmt->execute()) {

        http_response_code(201);

        echo json_encode([
            "message" => "Notice submitted for admin review",
            "id" => (string)$conn->insert_id
        ]);

    } else {

        http_response_code(500);

        echo json_encode([
            "detail" => "Could not save notice"
        ]);
    }

} else {

    http_response_code(405);

    echo json_encode([
        "detail" => "Method not allowed"
    ]);

}

$conn->close();

?>
