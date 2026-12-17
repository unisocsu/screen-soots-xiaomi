# ScreenTool – צילום והקלטת מסך לשיאומי מקשים

אפליקציית Android קטנה (Kotlin) לצילום מסך ולהקלטת מסך במכשירי שיאומי עם מקשים פיזיים, ללא צורך ברוט.

## מה האפליקציה עושה

- מסך ראשי עם שני כפתורים: 📸 **צילום מסך** ו-🎥 **הקלטת מסך**.
- בפעם הראשונה מבקשת הרשאת `MediaProjection` (אישור המערכת ללכידת המסך).
- **צילום מסך** – לוכדת פריים באמצעות `ImageReader` ושומרת קובץ PNG בתיקיית `Pictures/ScreenTool` דרך MediaStore.
- **הקלטת מסך** – מקליטה וידאו MP4 (720x1280, 30fps, H.264) לקובץ `record.mp4` בתיקיית האפליקציה (`getExternalFilesDir`).
- השירות `ScreenService` רץ כ-foreground service מסוג `mediaProjection` כדי שההקלטה לא תיקטע.

## מבנה הפרויקט

| נתיב | תיאור |
|---|---|
| `app/src/main/java/com/example/screentool/MainActivity.kt` | מסך הבקרה ובקשת ההרשאה |
| `app/src/main/java/com/example/screentool/ScreenService.kt` | שירות הצילום וההקלטה |
| `.github/workflows/main.yml` | בניית APK אוטומטית |
| `.github/workflows/download-webpage.yml` | Workflow עזר ידני: שומר דף אינטרנט לקובץ בודד (Chromium + SingleFile) לשימוש אופליין |

## דרישות

- Android 8.0 (API 26) ומעלה (`minSdk 26`, `compileSdk/targetSdk 34`)
- אישור `MediaProjection` מהמשתמש בכל הפעלת לכידה

## בנייה

הפרויקט נבנה באמצעות Gradle. אפשר לפתוח ב-Android Studio, או להריץ את ה-workflow `main.yml` ב-GitHub Actions ולהוריד את ה-APK מ-Artifacts.
