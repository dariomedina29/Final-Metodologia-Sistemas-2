import os
from databases import Database
from dotenv import load_dotenv

load_dotenv()
DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "mysql+aiomysql://root:dario@localhost:3306/clinica_api"
)
db = Database(DATABASE_URL)
