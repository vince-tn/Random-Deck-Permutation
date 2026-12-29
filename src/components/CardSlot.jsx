import { memo } from 'react';
import { useDraggable, useDroppable } from '@dnd-kit/core';
import Card from './Card';

const CardSlot = ({ index, code, revealed, disabled }) => {
  const { attributes, listeners, setNodeRef: setDragRef, isDragging } = useDraggable({ id: index, disabled });
  const { setNodeRef: setDropRef, isOver } = useDroppable({ id: index, disabled });

  const setRefs = (node) => {
    setDragRef(node);
    setDropRef(node);
  };

  return (
    <div
      ref={setRefs}
      className={`card-container ${isDragging ? 'dragging-out' : ''} ${isOver && !isDragging ? 'drop-target' : ''} ${disabled ? 'locked' : ''}`}
      {...attributes}
      {...listeners}
      aria-label={revealed ? `Card ${index + 1}, ${code.replace('0', '10')}` : `Card ${index + 1}, face down`}
    >
      <Card code={code} revealed={revealed} />
    </div>
  );
};

export default memo(CardSlot);
