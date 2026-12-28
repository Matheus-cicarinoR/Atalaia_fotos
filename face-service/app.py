from fastapi import FastAPI, File, UploadFile, HTTPException
from insightface.app import FaceAnalysis
import numpy as np
import cv2

app = FastAPI(title="Atalaia Face Recognition Service")

# buffalo_l: modelo padrão do InsightFace com embeddings de 512 dimensões (ArcFace)
face_app = FaceAnalysis(name="buffalo_l", providers=["CPUExecutionProvider"])
face_app.prepare(ctx_id=0, det_size=(640, 640))


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/extract")
async def extract_faces(file: UploadFile = File(...)):
    contents = await file.read()
    np_arr = np.frombuffer(contents, np.uint8)
    img = cv2.imdecode(np_arr, cv2.IMREAD_COLOR)

    if img is None:
        raise HTTPException(status_code=400, detail="Imagem inválida")

    faces = face_app.get(img)
    results = []
    for face in faces:
        embedding = face.normed_embedding.tolist()
        bbox = [float(x) for x in face.bbox.tolist()]
        results.append({
            "embedding": embedding,
            "bbox": bbox,
            "det_score": float(face.det_score),
        })

    return {"faces": results}
