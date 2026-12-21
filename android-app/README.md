# JAADUGAR Android

Initial Java/XML Android application for the JAADUGAR publishing website.

## Build outputs
The GitHub Actions workflow builds an installable debug APK, an unsigned release APK and an unsigned release AAB. Release outputs are not Play Store-ready until a release keystore is configured and signing is added. Do not distribute the unsigned release APK as an installable app.

## Content
The app provides a native JAADUGAR launcher and opens the existing live website sections in Android Custom Tabs. Website content remains the source of truth, so published website updates appear without rebuilding the app.

## Package
com.jaadugar.app

## Scope
This is the first build foundation. Native offline reading, in-app reader, notifications and secure admin publishing are not implemented yet. GitHub Pages does not provide a private server-side admin API by itself.
