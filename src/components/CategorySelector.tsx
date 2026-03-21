import { useState } from 'react';
import { Pencil, Trash2, Check, X, Plus, Settings } from 'lucide-react';
import type { Category } from '../schema';

interface CategorySelectorProps {
  categories: Category[];
  selectedIds: number[];
  onToggle: (id: number) => void;
  onAdd: (name: string, hue: number) => void;
  onUpdate: (id: number, updates: { name?: string; hue?: number }) => void;
  onDelete: (id: number) => void;
}

export const CategorySelector = ({ 
  categories, 
  selectedIds, 
  onToggle, 
  onAdd,
  onUpdate,
  onDelete
}: CategorySelectorProps) => {
  const [newCat, setNewCat] = useState('');
  const [newHue, setNewHue] = useState(200);
  const [isManaging, setIsManaging] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState('');
  const [editHue, setEditHue] = useState(200);

  const handleAdd = () => {
    if (newCat.trim() && newCat.length <= 20) {
      onAdd(newCat.trim(), newHue);
      setNewCat('');
      setNewHue(200);
    }
  };

  const handleEdit = (cat: Category) => {
    setEditingId(cat.id);
    setEditName(cat.name);
    setEditHue(cat.hue);
  };

  const handleSaveEdit = () => {
    if (editingId && editName.trim() && editName.length <= 20) {
      onUpdate(editingId, { name: editName.trim(), hue: editHue });
      setEditingId(null);
    }
  };

  const activeCategory = categories.find(c => selectedIds.includes(c.id));

  return (
    <div className="category-selector">
      <div className="select-container">
        <select 
          value={selectedIds[0] || ''} 
          onChange={(e) => {
            const id = Number(e.target.value);
            onToggle(id || 0);
          }}
          style={activeCategory ? { borderLeft: `4px solid hsl(${activeCategory.hue}, 70%, 55%)` } : {}}
        >
          <option value="">Uncategorized</option>
          {categories.map(cat => (
            <option key={cat.id} value={cat.id}>
              {cat.name}
            </option>
          ))}
        </select>
      </div>

      <div className="category-meta-actions">
        <button 
          className="btn-manage" 
          onClick={() => setIsManaging(!isManaging)}
          title={isManaging ? 'Close' : 'Manage'}
        >
          {isManaging ? <X size={16} /> : <Settings size={16} />}
          <span>{isManaging ? 'Close' : 'Manage Categories'}</span>
        </button>
      </div>

      {isManaging && (
        <div className="category-manager">
          <div className="category-manager-list">
            {categories.map(cat => (
              <div key={cat.id} className="category-manager-item-wrapper">
                {editingId === cat.id ? (
                  <div className="category-edit-full-form">
                    <div className="cat-inputsRow">
                      <input 
                        autoFocus
                        type="text" 
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        placeholder="Category Name"
                      />
                      <div className="cat-item-actions">
                        <button onClick={handleSaveEdit} title="Save"><Check size={14} /></button>
                        <button onClick={() => setEditingId(null)} title="Cancel"><X size={14} /></button>
                      </div>
                    </div>
                    <div className="hue-picker-container">
                      <div className="hue-preview" style={{ backgroundColor: `hsl(${editHue}, 70%, 55%)` }} />
                      <input 
                        type="range" 
                        min="0" 
                        max="360" 
                        value={editHue} 
                        onChange={(e) => setEditHue(Number(e.target.value))}
                        className="hue-slider"
                      />
                    </div>
                  </div>
                ) : (
                  <div className="category-manager-item">
                    <div className="cat-name-container">
                      <div className="cat-color-dot" style={{ backgroundColor: `hsl(${cat.hue}, 70%, 55%)` }} />
                      <span className="cat-name">{cat.name}</span>
                    </div>
                    <div className="cat-item-actions">
                      <button onClick={() => handleEdit(cat)} title="Edit"><Pencil size={14} /></button>
                      <button 
                        className="btn-cat-delete"
                        title="Delete"
                        onClick={() => {
                          if (confirm(`Delete category "${cat.name}"?`)) onDelete(cat.id);
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          <div className="add-category-full-form">
            <div className="cat-inputsRow">
              <input 
                type="text" 
                placeholder="New category..." 
                value={newCat}
                onChange={(e) => setNewCat(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
              />
              <button 
                onClick={handleAdd} 
                disabled={!newCat.trim()}
                title="Add category"
              >
                <Plus size={16} />
              </button>
            </div>
            {newCat.trim() && (
              <div className="hue-picker-container">
                <div className="hue-preview" style={{ backgroundColor: `hsl(${newHue}, 70%, 55%)` }} />
                <input 
                  type="range" 
                  min="0" 
                  max="360" 
                  value={newHue} 
                  onChange={(e) => setNewHue(Number(e.target.value))}
                  className="hue-slider"
                />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
