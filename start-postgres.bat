@echo off
"%USERPROFILE%\pgsql\bin\pg_ctl.exe" -D "%USERPROFILE%\postgres_data" -l "%USERPROFILE%\postgres_data\postgres.log" start
echo PostgreSQL started on localhost:5432
