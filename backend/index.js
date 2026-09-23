// server/index.js
const path = require('path');
const dns = require('dns').promises;
const express = require("express");

const PORT = process.env.PORT || 3001;

const app = express();

app.use(express.json());

app.use(function(req, res, next) {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type, Accept");
  next();
});

const getPreviewData = async (url) => {

  const { getLinkPreview } = require("link-preview-js");

  // Keep the same response shape that link-preview-generator returned
  const preview = await getLinkPreview(url, {
    timeout: 10000,
    // Resolve the host first so the library can block requests to local addresses
    resolveDNSHost: async (link) => {
      const { address } = await dns.lookup(new URL(link).hostname);
      return address;
    },
  });
  const images = preview.images || [];
  const favicons = preview.favicons || [];
  return {
    title: preview.title,
    description: preview.description,
    domain: new URL(preview.url).hostname,
    img: images.length > 0 ? images[0] : null,
    favicon: favicons.length > 0 ? favicons[0] : null,
  };
}

// Have Node serve the files for our built React app
app.use(express.static(path.resolve(__dirname, '../frontend/build')));

app.post("/api", async (req, res) => {
  // test
  // console.log(req.body)
  // res.json({ msg: "hi from server" })

  await getPreviewData(req.body.url).then(prev => {
    res.json({ data: prev });
  }).catch(err => {
    console.log('this is error!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!',err);
    res.json({ msg: 'error', error: `${err}` });
  })
});

// All other GET requests not handled before will return our React app
app.get('*', (req, res) => {
  res.sendFile(path.resolve(__dirname, '../frontend/build', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Server listening on ${PORT}`);
});