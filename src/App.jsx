import React, { useState } from 'react';
import GameCanvas from './components/GameCanvas';

function App() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [keyMappings, setKeyMappings] = useState(['a', 's', 'j', 'k', 'l']);

  const handleHit = () => {
    setScore((prev) => prev + 10 + combo * 5);
    setCombo((prev) => prev + 1);
  };

  const handleMiss = () => {
    setCombo(0);
  };

  const toggleGame = () => {
    if (!isPlaying) {
      setScore(0);
      setCombo(0);
    }
    setIsPlaying(!isPlaying);
  };

  const updateKeyMapping = (index, newKey) => {
    if (!newKey) return;
    setKeyMappings((prev) => {
      const newMappings = [...prev];
      newMappings[index] = newKey.toLowerCase();
      return newMappings;
    });
  };

  return (
    <div style={{ textAlign: 'center', padding: '20px' }}>
      <h1>Guitar Hero Clone</h1>

      <div style={{ marginBottom: '20px' }}>
        <h2>Score: {score} | Combo: {combo}</h2>
        <button onClick={toggleGame} style={{ padding: '10px 20px', fontSize: '18px' }}>
          {isPlaying ? 'Stop Game' : 'Start Game'}
        </button>
      </div>

      {!isPlaying && (
        <div style={{ marginBottom: '20px' }}>
          <h3>Key Bindings</h3>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
            {keyMappings.map((key, index) => (
              <div key={index}>
                <label>Lane {index + 1}: </label>
                <input
                  type="text"
                  maxLength={1}
                  value={key}
                  onChange={(e) => updateKeyMapping(index, e.target.value)}
                  style={{ width: '30px', textAlign: 'center' }}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      <GameCanvas
        isPlaying={isPlaying}
        keyMappings={keyMappings}
        onHit={handleHit}
        onMiss={handleMiss}
      />
    </div>
  );
}

export default App;
