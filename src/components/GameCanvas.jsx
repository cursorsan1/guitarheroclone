import React, { useEffect, useRef } from 'react';

const LANE_COUNT = 5;
const CANVAS_WIDTH = 400;
const CANVAS_HEIGHT = 600;
const LANE_WIDTH = CANVAS_WIDTH / LANE_COUNT;
const STRIKE_LINE_Y = CANVAS_HEIGHT - 100;
const NOTE_RADIUS = 20;
const NOTE_SPEED = 5;
const SPAWN_RATE_MS = 800; // time between spawns
const HIT_THRESHOLD = 40; // max distance from strike line to count as a hit

const GameCanvas = ({ isPlaying, keyMappings, onHit, onMiss }) => {
  const canvasRef = useRef(null);

  // Refs for game state to avoid stale closures in requestAnimationFrame
  const gameStateRef = useRef({
    notes: [],
    lastSpawnTime: 0,
    animationFrameId: null
  });

  // We need to keep callbacks in refs so the game loop always has the latest versions
  // without needing to re-bind the game loop on every render.
  const callbacksRef = useRef({ onHit, onMiss });
  useEffect(() => {
    callbacksRef.current = { onHit, onMiss };
  }, [onHit, onMiss]);

  // Ref for key mappings to use in event listener
  const keyMappingsRef = useRef(keyMappings);
  useEffect(() => {
    keyMappingsRef.current = keyMappings;
  }, [keyMappings]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isPlaying) return;

      const key = e.key.toLowerCase();
      const laneIndex = keyMappingsRef.current.indexOf(key);

      if (laneIndex !== -1) {
        // A valid key was pressed for a lane. Check for notes.
        const state = gameStateRef.current;
        let hitNoteIndex = -1;
        let minDistance = Infinity;

        // Find the closest note in the corresponding lane
        for (let i = 0; i < state.notes.length; i++) {
          const note = state.notes[i];
          if (note.lane === laneIndex) {
            const distance = Math.abs(note.y - STRIKE_LINE_Y);
            if (distance < minDistance) {
              minDistance = distance;
              hitNoteIndex = i;
            }
          }
        }

        if (hitNoteIndex !== -1 && minDistance <= HIT_THRESHOLD) {
          // Hit!
          state.notes.splice(hitNoteIndex, 1);
          callbacksRef.current.onHit();
        } else {
           // Optional: You could count pressing a key when no note is present as a miss
           // callbacksRef.current.onMiss();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isPlaying]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const spawnNote = (timestamp) => {
      const state = gameStateRef.current;
      if (timestamp - state.lastSpawnTime > SPAWN_RATE_MS) {
        const laneIndex = Math.floor(Math.random() * LANE_COUNT);
        state.notes.push({
          id: Date.now() + Math.random(),
          lane: laneIndex,
          y: -NOTE_RADIUS, // Start above the canvas
          active: true
        });
        state.lastSpawnTime = timestamp;
      }
    };

    const updateAndDraw = (timestamp) => {
      const state = gameStateRef.current;

      // Clear canvas
      ctx.fillStyle = '#111';
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Draw lanes
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 2;
      for (let i = 1; i < LANE_COUNT; i++) {
        ctx.beginPath();
        ctx.moveTo(i * LANE_WIDTH, 0);
        ctx.lineTo(i * LANE_WIDTH, CANVAS_HEIGHT);
        ctx.stroke();
      }

      // Draw strike line
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, STRIKE_LINE_Y);
      ctx.lineTo(CANVAS_WIDTH, STRIKE_LINE_Y);
      ctx.stroke();

      // Draw target circles (hit zones)
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      for (let i = 0; i < LANE_COUNT; i++) {
        ctx.beginPath();
        ctx.arc(i * LANE_WIDTH + LANE_WIDTH / 2, STRIKE_LINE_Y, NOTE_RADIUS, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Draw key labels
        if (keyMappingsRef.current[i]) {
          ctx.fillStyle = '#aaa';
          ctx.font = '16px sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(keyMappingsRef.current[i].toUpperCase(), i * LANE_WIDTH + LANE_WIDTH / 2, STRIKE_LINE_Y + NOTE_RADIUS + 25);
        }
      }

      if (isPlaying) {
        spawnNote(timestamp);

        // Update and draw notes
        const currentNotes = state.notes;
        for (let i = currentNotes.length - 1; i >= 0; i--) {
          const note = currentNotes[i];
          note.y += NOTE_SPEED;

          // Draw note
          ctx.fillStyle = getLaneColor(note.lane);
          ctx.beginPath();
          ctx.arc(note.lane * LANE_WIDTH + LANE_WIDTH / 2, note.y, NOTE_RADIUS, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#fff';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Check for misses
          if (note.y > STRIKE_LINE_Y + HIT_THRESHOLD) {
            currentNotes.splice(i, 1);
            callbacksRef.current.onMiss();
          }
        }
      } else {
        // Render stopped state overlay
        ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        ctx.fillStyle = '#fff';
        ctx.font = '30px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('Press Start', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);

        // reset game state when stopped
        state.notes = [];
        state.lastSpawnTime = 0;
      }

      state.animationFrameId = requestAnimationFrame(updateAndDraw);
    };

    // Start loop
    gameStateRef.current.animationFrameId = requestAnimationFrame(updateAndDraw);

    return () => {
      // Cleanup loop on unmount
      cancelAnimationFrame(gameStateRef.current.animationFrameId);
    };
  }, [isPlaying]); // only re-run if isPlaying changes. Key mappings are handled by ref.

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_WIDTH}
      height={CANVAS_HEIGHT}
      style={{ border: '2px solid #555', display: 'block', margin: '0 auto', backgroundColor: '#000' }}
    />
  );
};

// Helper function for colors
function getLaneColor(laneIndex) {
  const colors = ['#00ff00', '#ff0000', '#ffff00', '#0000ff', '#ff8800'];
  return colors[laneIndex % colors.length];
}

export default GameCanvas;
