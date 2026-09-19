import os

files = [
    r"C:\Users\Administrador\Desktop\nerosystem\mediband\frontend\src\components\Layout.tsx",
    r"C:\Users\Administrador\Desktop\nerosystem\mediband\frontend\src\pages\private\Login.tsx",
    r"C:\Users\Administrador\Desktop\nerosystem\mediband\frontend\src\pages\private\QRView.tsx",
    r"C:\Users\Administrador\Desktop\nerosystem\mediband\frontend\src\pages\private\Register.tsx",
    r"C:\Users\Administrador\Desktop\nerosystem\mediband\frontend\index.html",
    r"C:\Users\Administrador\Desktop\nerosystem\mediband\frontend\vite.config.ts"
]

for f in files:
    with open(f, "r", encoding="utf-8") as file:
        content = file.read()
    content = content.replace("MediBand", "NuviMed").replace("mediband-qr", "nuvimed-qr")
    with open(f, "w", encoding="utf-8") as file:
        file.write(content)
