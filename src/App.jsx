import React, { useEffect, useState } from "react";
import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(url, anonKey);

export default function App() {
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [displayName, setDisplayName] = useState("");
  const [groups, setGroups] = useState([]);
  const [selectedGroup, setSelectedGroup] = useState("");
  const [readings, setReadings] = useState([]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [groupName, setGroupName] = useState("");
  const [amount, setAmount] = useState("");
  const [readingDate, setReadingDate] = useState(new Date().toISOString().slice(0,10));
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, current) => setSession(current));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session) loadAccount();
    else { setProfile(null); setGroups([]); setReadings([]); }
  }, [session]);

  useEffect(() => {
    if (selectedGroup) loadReadings(selectedGroup);
    else setReadings([]);
  }, [selectedGroup]);

  async function loadAccount() {
    const { data: p, error: pe } = await supabase.from("profiles").select("id,email,display_name,is_admin").eq("id", session.user.id).maybeSingle();
    if (pe) setMessage("Profil : " + pe.message);
    setProfile(p);
    const [displayName, setDisplayName] = useState("");
    const { data, error } = await supabase.from("rain_groups").select("id,name,created_at").order("created_at", { ascending: false });
    if (error) setMessage("Chargement des groupes : " + error.message);
    setGroups(data || []);
    if (data?.length) setSelectedGroup(current => current || data[0].id);
  }

  async function loadReadings(groupId) {
  const { data, error } = await supabase
    .from("rain_readings")
    .select("id,group_id,user_id,reading_date,amount_mm,created_at")
    .eq("group_id", groupId)
    .order("reading_date", { ascending: false })
    .limit(100);

  if (error) {
    setMessage("Chargement des relevés : " + error.message);
    setReadings([]);
    return;
  }

  const userIds = [...new Set((data || []).map(r => r.user_id).filter(Boolean))];

  const { data: profiles, error: profileError } = await supabase
    .from("profiles")
    .select("id,display_name")
    .in("id", userIds);

  if (profileError) {
    setMessage("Chargement des noms : " + profileError.message);
  }

  const names = Object.fromEntries(
    (profiles || []).map(p => [p.id, p.display_name])
  );

  setReadings((data || []).map(r => ({
    ...r,
    display_name: names[r.user_id] || "Participant"
  })));
}

  async function signIn(e) {
    e.preventDefault(); setBusy(true); setMessage("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setBusy(false); setMessage(error ? error.message : "Connexion réussie.");
  }

  async function signUp(e) {
    e.preventDefault(); setBusy(true); setMessage("");
    const { error } = await supabase.auth.signUp({ email, password });
    setBusy(false);
    setMessage(error ? error.message : "Compte créé. Si Supabase demande une confirmation par e-mail, ouvre le message reçu puis connecte-toi.");
  }

  async function signOut() { await supabase.auth.signOut(); setMessage("Déconnecté."); }

  async function createGroup(e) {
    e.preventDefault();
    if (!groupName.trim()) return;
    setBusy(true); setMessage("");
    const { data, error } = await supabase.from("rain_groups").insert({ name: groupName.trim() }).select("id,name").single();
    setBusy(false);
    if (error) setMessage("Création du groupe : " + error.message);
    else {
      setGroupName("");
      setMessage("Groupe créé.");
      await loadAccount();
      if (data?.id) setSelectedGroup(data.id);
    }
  }

  async function addReading(e) {
    e.preventDefault();
    if (!selectedGroup || amount === "") return;
    setBusy(true); setMessage("");
    const { error } = await supabase.from("rain_readings").insert({
      group_id: selectedGroup,
      reading_date: readingDate,
      amount_mm: Number(amount)
    });
    setBusy(false);
    if (error) setMessage("Enregistrement : " + error.message);
    else { setAmount(""); setMessage("Relevé enregistré."); loadReadings(selectedGroup); }
  }

  if (!session) return <main className="page">
    <header className="hero"><div className="drop">💧</div><div><h1>PLUVI’EAU</h1><p>La pluie mesurée, partagée</p></div></header>
    <section className="panel auth">
      <h2>Bienvenue</h2>
      <p>Connecte-toi pour consulter les relevés de tes groupes.</p>
      <form onSubmit={signIn}>
        <label>Adresse e-mail<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required /></label>
        <label>Mot de passe<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required /></label>
        <button disabled={busy}>Se connecter</button>
      </form>
      <button className="secondary" disabled={busy} onClick={signUp}>Créer un compte</button>
      {message && <p className="message">{message}</p>}
    </section>
    <p className="foot">PLUVI’EAU · Première version de test</p>
  </main>;

  return <main className="page">
    <header className="topbar">
      <div className="brand"><span className="drop">💧</span><div><h1>PLUVI’EAU</h1><p>La pluie mesurée, partagée</p></div></div>
      <button className="secondary small" onClick={signOut}>Déconnexion</button>
    </header>
    <section className="welcome"><div><span className="eyebrow">ESPACE PERSONNEL</span><h2>Bonjour{profile?.display_name ? " " + profile.display_name : ""} !</h2><p>Retrouve les mesures de pluie de tes groupes.</p></div>{profile?.is_admin && <span className="admin">Administrateur</span>}</section>
    <section className="panel">
      <h3>Mes groupes</h3>
      {groups.length ? <select value={selectedGroup} onChange={e=>setSelectedGroup(e.target.value)}>{groups.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select> : <p>Aucun groupe visible pour le moment. Tu peux en créer un ci-dessous.</p>}
      <form className="inline-form" onSubmit={createGroup}><input placeholder="Nom du nouveau groupe" value={groupName} onChange={e=>setGroupName(e.target.value)} /><button disabled={busy}>Créer un groupe</button></form>
    </section>
    <section className="panel">
      <h3>Ajouter un relevé</h3>
      <form className="reading-form" onSubmit={addReading}>
        <label>Date du relevé<input type="date" value={readingDate} onChange={e=>setReadingDate(e.target.value)} required /></label>
        <label>Pluie (mm)<input type="number" min="0" step="0.1" placeholder="Ex. 4,5" value={amount} onChange={e=>setAmount(e.target.value)} required /></label>
        <button disabled={busy || !selectedGroup}>Enregistrer</button>
      </form>
    </section>
    <section className="panel">
      <h3>Derniers relevés</h3>
      {!selectedGroup ? <p>Choisis ou crée un groupe pour voir ses relevés.</p> : readings.length ? <div className="table-wrap"><table><thead><tr><th>Date</th><th>Pluie</th></tr></thead><tbody>{readings.map(r=><tr key={r.id}><td>{new Date(r.reading_date+"T12:00:00").toLocaleDateString("fr-FR")}</td><td><strong>{Number(r.amount_mm).toLocaleString("fr-FR")} mm</strong></td></tr>)}</tbody></table></div> : <p>Aucun relevé dans ce groupe pour le moment.</p>}
    </section>
    {message && <p className="message">{message}</p>}
    <p className="foot">Version de démarrage · Certaines fonctions seront ajoutées ensuite.</p>
  </main>;
}
