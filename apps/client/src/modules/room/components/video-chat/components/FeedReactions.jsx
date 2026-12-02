import { useEffect } from "react";
import useStore from "../../../../../store";

function FeedReaction({ reaction, onRemove }) {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onRemove(reaction.id);
    }, 2800);

    return () => window.clearTimeout(timer);
  }, [reaction.id, onRemove]);

  return (
    <div className="pointer-events-none absolute bottom-16 left-1/2 z-20 -translate-x-1/2 animate-reaction-float text-4xl">
      {reaction.emoji}
    </div>
  );
}

function FeedReactions({ feedId }) {
  const { reactions, removeReaction } = useStore();
  const feedReactions = reactions.filter((reaction) => reaction.feedId === feedId);

  if (feedReactions.length === 0) return null;

  return (
    <>
      {feedReactions.map((reaction) => (
        <FeedReaction key={reaction.id} reaction={reaction} onRemove={removeReaction} />
      ))}
    </>
  );
}

export default FeedReactions;
