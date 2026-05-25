const express = require('express');
const path = require('path');
const multer = require('multer');

const app = express();
const preferredPort = Number(process.env.PORT || 3000);
const DEFAULT_IMAGE_URL = 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=600&q=80';
const upload = multer({ storage: multer.memoryStorage() });

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

function normalizeProfile(body) {
  const trimmedName = String(body.name || '').trim();
  const trimmedBio = String(body.bio || '').trim();
  const trimmedImageUrl = String(body.imageUrl || '').trim();

  if (!trimmedName) {
    return { error: 'Name is required.' };
  }

  return {
    name: trimmedName,
    bio: trimmedBio || 'No bio provided.',
    imageUrl: trimmedImageUrl || DEFAULT_IMAGE_URL,
    initials: trimmedName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join(''),
  };
}

async function resolveImageSource(imageUrl) {
  if (!imageUrl) {
    return { imageSrc: DEFAULT_IMAGE_URL };
  }

  try {
    const response = await fetch(imageUrl, { redirect: 'follow' });

    if (!response.ok) {
      return { imageSrc: null };
    }

    const contentType = response.headers.get('content-type') || '';
    if (!contentType.startsWith('image/')) {
      return { imageSrc: null };
    }

    const arrayBuffer = await response.arrayBuffer();
    const base64 = Buffer.from(arrayBuffer).toString('base64');
    return { imageSrc: `data:${contentType};base64,${base64}` };
  } catch (_error) {
    return { imageSrc: null };
  }
}

app.post('/api/profile-card', upload.single('imageFile'), async (req, res) => {
  const normalized = normalizeProfile(req.body);

  if (normalized.error) {
    return res.status(400).json({ error: normalized.error });
  }

  const uploadedFile = req.file;
  let imageSrc = null;

  if (uploadedFile) {
    const contentType = uploadedFile.mimetype || 'application/octet-stream';
    imageSrc = `data:${contentType};base64,${uploadedFile.buffer.toString('base64')}`;
  } else {
    imageSrc = (await resolveImageSource(normalized.imageUrl)).imageSrc;
  }

  return res.json({
    profile: {
      ...normalized,
      imageSrc,
    },
  });
});

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

function startServer(port) {
  const server = app.listen(port, () => {
    console.log(`Profile card generator listening on http://localhost:${port}`);
  });

  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      startServer(port + 1);
      return;
    }

    throw error;
  });
}

startServer(preferredPort);
