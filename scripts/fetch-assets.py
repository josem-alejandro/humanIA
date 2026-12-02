import hashlib, pathlib, urllib.request, zipfile, io
URL = "https://github.com/josem-alejandro/humanIA/releases/download/assets-v1/humania-source.zip"
SHA = "b62192a8aa0df5c6ab57d5f8348dfc805b76e6aaf8229a31fd6ae4bef6daff94"
print("Descargando recursos originales de humanIA…")
data = urllib.request.urlopen(URL, timeout=120).read()
assert hashlib.sha256(data).hexdigest() == SHA, "El paquete no coincide con la entrega verificada"
with zipfile.ZipFile(io.BytesIO(data)) as archive:
    for name in archive.namelist():
        path = pathlib.PurePosixPath(name)
        if not path.is_absolute() and ".." not in path.parts and name.startswith(("public/models/", "public/images/", "docs/screenshots/")):
            archive.extract(name, ".")
print("Recursos listos.")

media = urllib.request.urlopen("https://github.com/josem-alejandro/humanIA/releases/download/assets-v1/humania-media-v2.zip", timeout=120).read()
assert hashlib.sha256(media).hexdigest() == "12e7b216e50e207f5317f22ce960c0098b7c2c2069fcb5c9e4ea0d006fb3c89c", "El paquete multimedia no coincide"
with zipfile.ZipFile(io.BytesIO(media)) as archive:
    for name in archive.namelist():
        path = pathlib.PurePosixPath(name)
        if not path.is_absolute() and ".." not in path.parts and name.startswith(("public/photos/", "public/video/")):
            archive.extract(name, ".")
print("Video y fotografías listos.")
