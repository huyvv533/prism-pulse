import { reddit, redis } from '@devvit/web/server';
import { generateDailyPuzzle, getUtcDateKey } from '../../shared/puzzle';

export const ensureScoreThreadComment = async (
  postId: `t3_${string}`
): Promise<`t1_${string}`> => {
  const cacheKey = `prism:scorethread:${postId}`;
  const cached = await redis.get(cacheKey);
  if (cached && cached.startsWith('t1_')) {
    return cached as `t1_${string}`;
  }

  const comment = await reddit.submitComment({
    id: postId,
    text: [
      '⚡ **Prism Pulse — Daily Score Thread**',
      '',
      'Solved today’s optical circuit? Tap **💬 Post Score to Thread** inside the game to reply here with your spoiler-free Emoji Beam Grid!',
    ].join('\n'),
    runAs: 'APP',
  });

  try {
    await comment.distinguish(true);
  } catch (err) {
    console.warn('Could not sticky score thread comment:', err);
  }

  await redis.set(cacheKey, comment.id);
  return comment.id;
};

export const createPost = async () => {
  const today = getUtcDateKey();
  const puzzle = generateDailyPuzzle(today);
  const post = await reddit.submitCustomPost({
    title: `⚡ Prism Pulse #${puzzle.puzzleNumber} (${today}) — Can You Hit Par ${puzzle.parMoves}?`,
  });

  try {
    await ensureScoreThreadComment(post.id);
  } catch (err) {
    console.warn('Failed to pre-create stickied score thread comment:', err);
  }

  return post;
};
