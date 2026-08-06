import 'dotenv/config';
import express from 'express';
import { createClient } from '@supabase/supabase-js';
import { fileURLToPath } from 'url';
import path from 'path';

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "admin123";

// === CONFIGURATION SUPABASE ===
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_KEY; 

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Middleware de vérification du mot de passe admin
const verifierAdmin = (req, res, next) => {
    const mdpRecu = req.headers['x-admin-password'];
    if (!mdpRecu || mdpRecu !== ADMIN_PASSWORD) {
        return res.status(401).json({ error: "Mot de passe administrateur incorrect ou manquant." });
    }
    next();
};

// 1. API : Récupérer tous les chants (Public)
app.get('/api/chants', async (req, res) => {
    const { data, error } = await supabase
        .from('chants')
        .select('*')
        .order('titre', { ascending: true });

    if (error) {
        return res.status(500).json({ error: error.message });
    }
    res.json(data);
});

// 2. API : Ajouter un nouveau chant (Protégé)
app.post('/api/chants', verifierAdmin, async (req, res) => {
    const { titre, paroles } = req.body;
    if (!titre || !paroles) {
        return res.status(400).json({ error: "Le titre et les paroles sont requis." });
    }

    const { data, error } = await supabase
        .from('chants')
        .insert([{ titre: titre.trim(), paroles }])
        .select();

    if (error) {
        return res.status(500).json({ error: error.message });
    }
    res.json(data[0]);
});

// 3. API : Supprimer un chant par son ID (Protégé)
app.delete('/api/chants/:id', verifierAdmin, async (req, res) => {
    const { id } = req.params;

    const { error } = await supabase
        .from('chants')
        .delete()
        .eq('id', Number(id));

    if (error) {
        return res.status(500).json({ error: error.message });
    }
    res.json({ message: "Chant supprimé avec succès" });
});

app.listen(PORT, () => {
    console.log(`Le site est disponible sur http://localhost:${PORT}`);
});
