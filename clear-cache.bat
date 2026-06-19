@echo off
echo Stopping any running Node processes...
echo.
echo Please make sure your Next.js dev server is stopped first (Ctrl+C in the terminal running npm run dev)
echo Press any key when ready, or Ctrl+C to cancel...
pause

echo Deleting .next cache...
rmdir /s /q ".next"
echo Done! Now run: npm run dev
