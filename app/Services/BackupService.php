<?php

namespace App\Services;

use App\Models\BackupRecord;
use App\Models\User;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\File;
use ZipArchive;

class BackupService
{
    public function backupDirectory(): string
    {
        $dir = storage_path('app/backups');
        if (! File::exists($dir)) {
            File::makeDirectory($dir, 0755, true);
        }

        return $dir;
    }

    public function createBackup(?User $actor = null): BackupRecord
    {
        $timestamp = now()->format('Y-m-d_His');
        $zipName = "backup_smkn1_jember_{$timestamp}.zip";
        $zipPath = $this->backupDirectory() . DIRECTORY_SEPARATOR . $zipName;
        $sqlPath = $this->backupDirectory() . DIRECTORY_SEPARATOR . "db_{$timestamp}.sql";

        try {
            $this->dumpDatabase($sqlPath);

            $zip = new ZipArchive();
            if ($zip->open($zipPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) !== true) {
                throw new \RuntimeException('Gagal membuat arsip ZIP backup.');
            }

            $zip->addFile($sqlPath, 'database.sql');

            $publicStorage = storage_path('app/public');
            if (File::exists($publicStorage)) {
                $files = File::allFiles($publicStorage);
                foreach ($files as $file) {
                    $relative = 'storage/' . str_replace('\\', '/', $file->getRelativePathname());
                    $zip->addFile($file->getRealPath(), $relative);
                }
            }

            $zip->close();
            File::delete($sqlPath);

            $size = File::size($zipPath);

            $record = BackupRecord::create([
                'filename' => $zipName,
                'disk' => 'local',
                'size_bytes' => $size,
                'status' => 'success',
                'notes' => 'Backup database MySQL & file storage berhasil.',
                'created_by' => $actor?->id,
            ]);

            ActivityLogService::record('backup_created', BackupRecord::class, $record->id, null, ['filename' => $zipName], $actor);

            return $record;
        } catch (\Throwable $e) {
            if (File::exists($sqlPath)) {
                File::delete($sqlPath);
            }

            return BackupRecord::create([
                'filename' => $zipName,
                'disk' => 'local',
                'size_bytes' => 0,
                'status' => 'failed',
                'notes' => $e->getMessage(),
                'created_by' => $actor?->id,
            ]);
        }
    }

    public function restoreFromZip(string $zipFilePath, ?User $actor = null): void
    {
        $extractDir = $this->backupDirectory() . DIRECTORY_SEPARATOR . 'restore_tmp_' . time();
        File::makeDirectory($extractDir, 0755, true);

        Artisan::call('down');

        try {
            $zip = new ZipArchive();
            if ($zip->open($zipFilePath) !== true) {
                throw new \RuntimeException('File backup ZIP tidak valid atau rusak.');
            }

            $zip->extractTo($extractDir);
            $zip->close();

            $sqlFile = $extractDir . DIRECTORY_SEPARATOR . 'database.sql';
            if (! File::exists($sqlFile)) {
                throw new \RuntimeException('File database.sql tidak ditemukan di dalam arsip backup.');
            }

            $this->importDatabase($sqlFile);

            $restoredStorage = $extractDir . DIRECTORY_SEPARATOR . 'storage';
            if (File::exists($restoredStorage)) {
                File::copyDirectory($restoredStorage, storage_path('app/public'));
            }

            ActivityLogService::record('backup_restored', null, null, null, ['file' => basename($zipFilePath)], $actor);
        } finally {
            File::deleteDirectory($extractDir);
            Artisan::call('up');
        }
    }

    private function dumpDatabase(string $outputPath): void
    {
        $host = config('database.connections.mysql.host', '127.0.0.1');
        $port = config('database.connections.mysql.port', '3306');
        $db = config('database.connections.mysql.database');
        $user = config('database.connections.mysql.username');
        $pass = config('database.connections.mysql.password');

        $bin = $this->resolveMysqlBinary('mysqldump');
        $passArg = $pass !== '' && $pass !== null ? ' -p' . escapeshellarg($pass) : '';

        $cmd = sprintf(
            '%s -h %s -P %s -u %s%s --single-transaction --routines --triggers %s > %s 2>&1',
            escapeshellarg($bin),
            escapeshellarg($host),
            escapeshellarg((string) $port),
            escapeshellarg($user),
            $passArg,
            escapeshellarg($db),
            escapeshellarg($outputPath)
        );

        exec($cmd, $output, $code);
        if ($code !== 0 || ! File::exists($outputPath) || File::size($outputPath) === 0) {
            throw new \RuntimeException('mysqldump gagal: ' . implode("\n", $output));
        }
    }

    private function importDatabase(string $sqlFilePath): void
    {
        $host = config('database.connections.mysql.host', '127.0.0.1');
        $port = config('database.connections.mysql.port', '3306');
        $db = config('database.connections.mysql.database');
        $user = config('database.connections.mysql.username');
        $pass = config('database.connections.mysql.password');

        $bin = $this->resolveMysqlBinary('mysql');
        $passArg = $pass !== '' && $pass !== null ? ' -p' . escapeshellarg($pass) : '';

        $cmd = sprintf(
            '%s -h %s -P %s -u %s%s %s < %s 2>&1',
            escapeshellarg($bin),
            escapeshellarg($host),
            escapeshellarg((string) $port),
            escapeshellarg($user),
            $passArg,
            escapeshellarg($db),
            escapeshellarg($sqlFilePath)
        );

        exec($cmd, $output, $code);
        if ($code !== 0) {
            throw new \RuntimeException('Restore MySQL gagal: ' . implode("\n", $output));
        }
    }

    private function resolveMysqlBinary(string $name): string
    {
        if (PHP_OS_FAMILY === 'Windows') {
            $xampp = "C:\\xampp\\mysql\\bin\\{$name}.exe";
            if (File::exists($xampp)) {
                return $xampp;
            }
        }

        return $name;
    }
}
