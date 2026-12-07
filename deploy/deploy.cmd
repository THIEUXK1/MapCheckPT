@echo off
rem Deploy 1 cham: deploy\deploy.cmd   |   quay lai ban truoc: deploy\deploy.cmd -Rollback
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0deploy.ps1" %*
