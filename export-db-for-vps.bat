@echo off
echo Exporting local PostgreSQL database for Hostinger VPS...
"%USERPROFILE%\pgsql\bin\pg_dump.exe" -U postgres -h localhost -d education -F p -f education_backup.sql
echo Backup saved to Education\education_backup.sql
pause
