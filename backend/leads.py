import os
from dotenv import load_dotenv
import psycopg
from pydantic import BaseModel, Field
from psycopg.rows import dict_row
from fastapi import FastAPI, HTTPException, Response, Header, Depends
from fastapi.middleware.cors import CORSMiddleware
from supabase import create_client

load_dotenv()

auth_client = create_client(os.environ['SUPABASE_URL'], os.environ['SUPABASE_ANON_KEY'])

def current_user(authorization: str | None = Header(default=None)):
    if not authorization or not authorization.startswith('Bearer '):
        raise HTTPException(401, 'Sign in to continue')
    try:
        auth_client.auth.get_user(authorization[7:])
    except Exception:
        raise HTTPException(401, 'Session expired. Please sign in again')

app = FastAPI(title='Leads tracker', dependencies=[Depends(current_user)])
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv('FRONTEND_ORIGIN', 'http://localhost:5173').split(','),
    allow_methods=['*'],
    allow_headers=['*'],
)

ALLOWED_STATUS = ['new', 'contacted', 'interested', 'client', 'lost']

class LeadInput(BaseModel):
    business_name: str = Field(min_length=1, max_length=160)
    status: str = 'new'
    notes: str = ''
    contact: str = ''
    address: str = ''

def connection():
    return psycopg.connect(os.environ['SUPABASE_DB_URL'])

#create
@app.post('/leads', status_code=201)
def add_lead(lead: LeadInput):
    if lead.status not in ALLOWED_STATUS:
        raise HTTPException(422, 'choose the right status')
    with connection() as conn:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute(
                'insert into leads(business_name, status, notes, contact, address) values (%s, %s, %s, %s, %s) returning *',
                (lead.business_name.strip(), lead.status, lead.notes, lead.contact, lead.address)
            )
            return cur.fetchone()

#list the leads
@app.get('/leads')
def list_leads():
    with connection() as conn:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute('select * from leads order by id')
            return cur.fetchall()

#list ONE lead by ID
@app.get('/leads/{lead_id}')
def give_lead(lead_id: int):
    with connection() as conn:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute('select * from leads where id = %s', (lead_id,))
            row = cur.fetchone()
            if row is None:
                raise HTTPException(404, 'This business does not exist')
            return row

#update lead
@app.put('/leads/{lead_id}')
def update_lead(lead_id: int, lead: LeadInput):
    if lead.status not in ALLOWED_STATUS:
        raise HTTPException(422, 'Choose the right status')
    with connection() as conn:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute('update leads set business_name = %s, status= %s, notes = %s, contact= %s, address= %s where id = %s returning *',
                        (lead.business_name.strip(), lead.status, lead.notes, lead.contact, lead.address, lead_id))
            row = cur.fetchone()
            if row is None:
                raise HTTPException(404, 'This business does not exist')
            return row

#delete a lead
@app.delete('/leads/{lead_id}')
def delete_lead(lead_id: int):
    with connection() as conn:
        with conn.cursor(row_factory=dict_row) as cur:
            cur.execute('delete from leads where id = %s', (lead_id,))
            if cur.rowcount == 0:
                raise HTTPException(404, 'This business does not exist')
            return Response(status_code=204)

                        






        

