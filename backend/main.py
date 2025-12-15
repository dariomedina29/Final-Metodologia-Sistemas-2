from fastapi import FastAPI
from config.database import db
from routers import pacientes, medicos, turnos, reportes, auth
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Sistema de Turnos")

@app.on_event("startup")
async def startup():
    await db.connect()

@app.on_event("shutdown")
async def shutdown():
    await db.disconnect()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(pacientes.router, prefix="/pacientes", tags=["Pacientes"])
app.include_router(medicos.router, prefix="/medicos", tags=["Medicos"])
app.include_router(turnos.router, prefix="/turnos", tags=["Turnos"])
app.include_router(reportes.router, prefix="/reportes", tags=["Reportes"])
app.include_router(auth.router, prefix="/auth", tags=["Auth"]) 

