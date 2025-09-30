import { useState } from "react";

export default function NoteForm({ onSubmit }:{
  onSubmit: (v:{title:string; description?:string}) => void
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!title.trim()) return;
        onSubmit({ title: title.trim(), description: description.trim() || undefined });
        setTitle(""); setDescription("");
      }}
      style={{ display: "grid", gap: 8 }}
    >
      <input
        placeholder="Tiêu đề ghi chú"
        value={title}
        onChange={e=>setTitle(e.target.value)}
        required
      />
      <textarea
        placeholder="Mô tả (tuỳ chọn)"
        rows={2}
        value={description}
        onChange={e=>setDescription(e.target.value)}
      />
      <button type="submit">Check-in & Lưu ghi chú</button>
    </form>
  );
}
