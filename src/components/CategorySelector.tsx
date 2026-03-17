import { useState } from 'react';

interface Category {
  id: number;
  name: string;
}

interface CategorySelectorProps {
  categories: Category[];
  selectedIds: number[];
  onToggle: (id: number) => void;
  onAdd: (name: string) => void;
}

export const CategorySelector = ({ categories, selectedIds, onToggle, onAdd }: CategorySelectorProps) => {
  const [newCat, setNewCat] = useState('');

  const handleAdd = () => {
    if (newCat.trim() && newCat.length <= 20) {
      onAdd(newCat.trim());
      setNewCat('');
    }
  };

  return (
    <div className="category-selector">
      <div className="select-container">
        <select 
          value={selectedIds[0] || ''} 
          onChange={(e) => {
            const id = Number(e.target.value);
            // Clear current and toggle new (simplifying to single select for minimal dropdown UI)
            if (selectedIds.includes(id)) return;
            onToggle(id);
          }}
        >
          <option value="">Uncategorized</option>
          {categories.map(cat => (
            <option key={cat.id} value={cat.id}>{cat.name}</option>
          ))}
        </select>
      </div>
      <div className="add-category-inline">
        <input 
          type="text" 
          placeholder="Add category..." 
          value={newCat}
          onChange={(e) => setNewCat(e.target.value)}
          maxLength={20}
        />
        <button onClick={handleAdd} disabled={!newCat.trim()}>+</button>
      </div>
    </div>
  );
};
