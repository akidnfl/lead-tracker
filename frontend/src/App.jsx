import React, { useState, useEffect } from 'react';
import { api } from './lib/api'
import { deleteLead } from './lib/deleteLead';
import { supabase } from './lib/supabase';

function LeadHeader() {
  return <header><h1>Lead Tracker</h1><p>Track your leads</p></header>
}

function Footer() {
  return <footer><p>Made by Akid</p></footer>
}

function LeadCard({ lead, onDelete, onChangeStatus }){
  const [note, setNote] = useState(lead.notes);
  const [editing, setEditing] = useState(false);
  return <article>
    <h2>{lead.business_name}</h2>
    <p>{lead.contact}</p>
    <p>{lead.address}</p>
    <select value={lead.status} onChange={e => onChangeStatus(lead, e.target.value)}>
      <option value='new'>new</option>
      <option value='contacted'>contacted</option>
      <option value='interested'>interested</option>
      <option value='client'>client</option>
      <option value='lost'>lost</option>
      </select>
    {editing ? <input value={note} onChange={e => setNote(e.target.value)} /> : <p>{lead.notes}</p>}
    {editing
  ? <button onClick={() => { onChangeStatus({ ...lead, notes: note }, lead.status); setEditing(false); }}>Save</button>
  : <button onClick={() => setEditing(true)}>Edit notes</button>}
    <button className='delete' onClick={() => onDelete(lead)}>Delete</button>
  </article>
}

function Editor({ onCreate }) {
  const [title, setTitle] = useState('');
  const [contact, setContact] = useState('');
  const [address, setAddress] = useState('');

  async function submit(event) {
    event.preventDefault();
    const saved = await onCreate(title.trim(), contact, address);
    if (saved) {setTitle(''); setContact(''); setAddress('')}
  }

   return (
    <form onSubmit={submit}>
      <input placeholder='Business name' value={title} onChange={e => setTitle(e.target.value)} />
      <input placeholder='contact' value={contact} onChange={e => setContact(e.target.value)} />
      <input placeholder='address' value={address} onChange={e => setAddress(e.target.value)} />
      <button disabled={!title.trim()}>Add</button>
    </form>
  );
}

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');

  async function submit(e) {
    e.preventDefault();
    const { error } = await supabase.auth.signInWithPassword({ email, password});
    if (error) setMessage(error.message);
  }

   return (
    <main className='login'>
      <header>
        <h1>Welcome to Lead Tracker</h1>
        <p>Log in to see your leads</p>
      </header>
      <form onSubmit={submit}>
        <input type='email' value={email} onChange={e => setEmail(e.target.value)} placeholder='email' />
        <input type='password' value={password} onChange={e => setPassword(e.target.value)} placeholder='password' />
        <button>Log in</button>
        <p>{message}</p>
      </form>
    </main>
  );
}

export default function App() {
        const [leads, setLeads] = useState([]);
        const [loading, setLoading] = useState(true);
        const [error, setError] = useState('');

        const [session, setSession] = useState(null);

        useEffect(() => {
          supabase.auth.onAuthStateChange((event, newSession) => setSession(newSession));  
        }, []);

      

async function handleDelete(lead) {
  const deleted = await deleteLead(lead);
  if (deleted) setLeads(leads.filter(l => l.id !== lead.id));
}

async function addLead(title, contact, address) {
  const newLead = await api('', {
    method: 'POST',
    body: JSON.stringify({ business_name: title, status: 'new', notes:'', contact: contact , address: address}),
  });
  setLeads([...leads, newLead]);
  return true;
}

async function changeStatus(lead, status) {
  const updated = await api('/' + lead.id, { method: 'PUT', body: JSON.stringify({ business_name: lead.business_name, status: status, notes: lead.notes, contact: lead.contact, address: lead.address}) });
  setLeads(leads.map(l => l.id === updated.id ? updated : l));
}
  

useEffect(() => {
  document.title = 'Lead Tracker';
  if (!session) return;
  setLoading(true);
  setError('');
  api()
  .then(data => { setLeads(data); setLoading(false); })
  .catch(err => { setError(err.message); setLoading(false); })
}, [session]);

if (!session) return <Login />;

     return <main>
    <LeadHeader />
    <section className='stats'>
    <article>Total leads: {leads.length}</article>
    <article>New: {leads.filter(l => l.status === 'new').length}</article>
    <article>Contacted: {leads.filter(l => l.status === 'contacted').length}</article>
    <article>Interested: {leads.filter(l => l.status === 'interested').length}</article>
    <article>Clients: {leads.filter(l => l.status === 'client').length}</article>
    <article>Lost: {leads.filter(l => l.status === 'lost').length}</article>
    </section>
    <Editor onCreate={addLead} />
    {loading && <p>Loading...</p>}
    {error && <p>Error: {error}</p>}
    {!loading && !error && (leads.length ? <section className='posts'>{leads.map(l => <LeadCard key={l.id} lead={l} onDelete={handleDelete} onChangeStatus={changeStatus} />)}</section> : <p>No leads yet</p>)}
    <button onClick={() => supabase.auth.signOut()}>Log out</button>
    <Footer />
    </main>;
}