import { useEffect, useState } from "react";
import "./App.css";

const API_URL = import.meta.env.VITE_API_URL || "/api";

function App() {
  const [items, setItems] = useState([]);
  const [title, setTitle] = useState("");

  async function fetchItems() {
    const res = await fetch(`${API_URL}/items`);
    const data = await res.json();
    setItems(data);
  }

  async function addItem(e) {
    e.preventDefault();

    if (!title.trim()) return;

    await fetch(`${API_URL}/items`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ title }),
    });

    setTitle("");
    fetchItems();
  }

  useEffect(() => {
    fetchItems();
  }, []);

  return (
    <main className="container">
      <h1>Kairos Notes</h1>
      <p>Mini application Docker Compose avec React, Express et MongoDB.</p>

      <form onSubmit={addItem}>
        <input
          type="text"
          placeholder="Ajouter une note..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button type="submit">Ajouter</button>
      </form>

      <section>
        <h2>Notes</h2>

        {items.length === 0 ? (
          <p>Aucune note pour le moment.</p>
        ) : (
          <ul>
            {items.map((item) => (
              <li key={item._id}>{item.title}</li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}

export default App;