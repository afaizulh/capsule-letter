<?php
$servername = getenv('DB_HOST') ?: 'localhost';
$port       = (int)(getenv('DB_PORT') ?: 3306);
$database   = getenv('DB_DATABASE') ?: 'db_capsule_letter';
$username   = getenv('DB_USERNAME') ?: 'root';
$password   = getenv('DB_PASSWORD') !== false ? getenv('DB_PASSWORD') : '';

$conn = mysqli_connect($servername, $username, $password, $database, $port);
if (!$conn) {
    die("Koneksi database gagal: " . mysqli_connect_error());
}
mysqli_set_charset($conn, 'utf8mb4');

return $conn;
