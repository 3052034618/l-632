/**
 * local server entry file, for local development
 */
import app from './app.js';
import { initDatabase } from './db.js';
import { seedDatabase } from './seed.js';
import cron from 'node-cron';

const PORT = process.env.PORT || 3001;

console.log('正在初始化数据库...');
initDatabase();
seedDatabase();
console.log('数据库初始化完成');

const scheduledPushes: Array<{ time: string; message: string; userId?: number }> = [];

cron.schedule('0 6 * * *', () => {
  console.log('[定时推送] 每日早晨6点推送今日食谱推荐');
  const push = {
    time: new Date().toISOString(),
    type: 'morning_recommend',
    title: '🌅 早安！今日营养食谱已准备好',
    message: '根据您的健康目标，已为您生成今日早中晚三餐推荐食谱，请查收~'
  };
  scheduledPushes.push(push);
  console.log('[推送记录]', push);
});

cron.schedule('0 8,12,18 * * *', () => {
  const h = new Date().getHours();
  const meal = h === 8 ? '早餐' : h === 12 ? '午餐' : '晚餐';
  const emoji = h === 8 ? '🥣' : h === 12 ? '🥗' : '🍽️';
  console.log(`[定时提醒] ${meal}用餐提醒`);
  scheduledPushes.push({
    time: new Date().toISOString(),
    message: `${emoji} ${meal}时间到啦！别忘了记录今天的饮食哦~`
  });
});

console.log('[定时任务] 已启动：每日6:00食谱推送、8/12/18点用餐提醒');

app.get('/api/push/latest', (_req, res) => {
  const defaultPush = scheduledPushes.length > 0
    ? scheduledPushes[scheduledPushes.length - 1]
    : { time: new Date().toISOString(), title: '🌅 今日健康提醒', message: '保持均衡饮食，记录每一餐，让健康看得见！' };
  res.json({ code: 0, message: 'ok', data: defaultPush });
});

const server = app.listen(PORT, () => {
  console.log(`Server ready on port ${PORT}`);
});

process.on('SIGTERM', () => {
  console.log('SIGTERM signal received');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

export default app;
