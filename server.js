const express = require('express');
const cors = require('cors');
const fs = require('fs').promises;
const path = require('path');

const app = express();
app.use(cors());                 
app.use(express.json());         

const DATA_PATH = path.join(__dirname, 'data', 'events.json');

async function readEventsFile() {
  try {
    const content = await fs.readFile(DATA_PATH, 'utf8');
    const events = JSON.parse(content);
    if (!Array.isArray(events)) return [];
    return events;
  } catch (err) {
    if (err.code === 'ENOENT') {
      await fs.writeFile(DATA_PATH, JSON.stringify([], null, 2), 'utf8');
      return [];
    }
    console.error('Error reading events file:', err);
    throw err;
  }
}

async function writeEventsFile(events) {
  await fs.writeFile(DATA_PATH, JSON.stringify(events, null, 2), 'utf8');
}

app.get('/api/events', async (req, res) => {
  try {
    const events = await readEventsFile();
    res.json(events);
  } catch (err) {
    res.status(500).json({ error: 'Failed to read events file' });
  }
});

app.post('/api/events', async (req, res) => {
  try {
    const { title, description = '', date, location, maxAttendees } = req.body;

    if (!title || !date || !location || maxAttendees === undefined) {
      return res.status(400).json({ error: 'Missing required fields: title, date, location, maxAttendees' });
    }

    const parsedMax = Number(maxAttendees);
    if (!Number.isInteger(parsedMax) || parsedMax <= 0) {
      return res.status(400).json({ error: 'maxAttendees must be a positive integer' });
    }

    const d = new Date(date);
    if (isNaN(d.getTime())) {
      return res.status(400).json({ error: 'Invalid date format' });
    }

    const events = await readEventsFile();

    const newEvent = {
      eventId: 'EVT-' + Date.now(),
      title,
      description,
      date: d.toISOString(),
      location,
      maxAttendees: parsedMax,
      currentAttendees: 0,
      status: 'upcoming',
      createdAt: new Date().toISOString()
    };

    events.push(newEvent);
    await writeEventsFile(events);

    res.status(201).json(newEvent);
  } catch (err) {
    console.error('Error creating event:', err);
    res.status(500).json({ error: 'Failed to create event' });
  }
});

app.get('/', (req, res) => res.send('EventHub API is running'));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`EventHub API listening on port ${PORT}`);
});
