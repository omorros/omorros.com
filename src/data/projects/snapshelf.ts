import { defineFlow, defineProject } from './schema'

// The 120 kitchen photos of the second experiment, published under CC BY 4.0.
const TEST_SET = 'https://huggingface.co/datasets/omorros/kitchen-fruit-vegetable-detection'

export default defineProject({
  title: 'SnapShelf',
  description: 'A kitchen inventory app that reads a photo of your shopping, tracks what’s about to go off and suggests what to cook with it.',
  tags: ['React Native', 'FastAPI', 'Python', 'Computer Vision'],
  link: 'https://github.com/omorros/SnapShelf',
  slug: 'snapshelf',
  lastModified: '2026-12-25',
  category: 'personal',
  date: '2025-12',
  endDate: '2026-04',
  caseStudy: {
    dataset: { label: 'View the test set on Hugging Face', url: TEST_SET },
    thumbnail: { src: '/images/snapshelf/cover.jpg', alt: 'SnapShelf, a food inventory app, showing the pantry list sorted by expiry', screen: true },
    cardImage: { src: '/images/snapshelf/cover.jpg', alt: 'SnapShelf, a food inventory app, showing the pantry list sorted by expiry', screen: true },
    story: {
      insight: 'Choose the model in the kitchen, not in the lab.',
      facts: [
        { label: 'Stack', value: 'React Native, FastAPI, PostgreSQL, GPT-5.2, YOLOv8, TensorFlow' },
        { label: 'Research', value: 'BSc dissertation' },
        { label: 'Training data', value: '120,842 images, three public datasets merged' },
        { label: 'Test set', value: '120 kitchen photos I took, on Hugging Face', url: TEST_SET },
      ],
      context: 'It’s easy to forget what’s in the fridge until it has gone off. Inventory apps could help, but typing every item in is too much work. SnapShelf takes a photo of the shopping, lists what’s in it and gives each item an expiry date. I started it as a personal project, then ran two experiments to find out which kind of model reads that photo best.',
      walkthrough: {
        name: 'SnapShelf',
        bare: true,
        note: 'The photo is one of my test photos. The model replies and the pantry are sample data.',
        steps: [
          {
            title: 'Take a photo of the shopping',
            text: 'A vision model lists what’s in the photo and the app gives each item an expiry date.',
            image: { src: '/images/snapshelf/walk-scan.jpg', alt: 'A photo of a red pepper, an apple, a tomato, a cucumber and a carrot beside the app’s review list with the same five items, each with an expiry date' },
            points: [
              { text: 'Five items in the photo', at: [22, 29.3] },
              { text: 'Each one named, with an amount and a date', at: [42.8, 36.5] },
              { text: 'Nothing is saved until you confirm it', at: [71.7, 76.5] },
            ],
          },
          {
            title: 'See what goes off first',
            text: 'The pantry is sorted by expiry date, so the food to use first is on top.',
            image: { src: '/images/snapshelf/walk-inventory.jpg', alt: 'The pantry list with chicken, spinach and yogurt expiring in two or three days on top and the five items from the photo under them' },
            points: [
              { text: 'Three items to use within three days', at: [22.8, 22.6] },
              { text: 'The five from the photo', at: [53.4, 38] },
            ],
          },
          {
            title: 'Cook what’s about to go off',
            text: 'An LLM suggests recipes built around the food that expires first.',
            image: { src: '/images/snapshelf/walk-recipes.jpg', alt: 'Three recipe ideas beside a chicken traybake recipe whose chicken and spinach are marked as expiring in two days' },
            points: [
              { text: 'Why it suggests this one', at: [22.8, 58.4] },
              { text: 'Days left on each ingredient', at: [77.2, 49.7] },
              { text: 'The pepper, tomato and carrot from the photo', at: [77.2, 58.8] },
            ],
          },
        ],
      },
      flow: defineFlow({
        modes: {
          photo: { label: 'Photo', note: 'One photo of the shopping, and a vision model lists what’s in it.' },
          barcode: { label: 'Barcode', note: 'Scan one product and Open Food Facts names it.' },
        },
        tones: {
          input: { mark: 'dot' },
          draft: { mark: 'dot' },
          confirmed: { mark: 'dot' },
        },
        nodes: [
          { id: 'photo', label: 'Photo', note: 'The shopping in one picture', detail: 'Expo, shrunk to 1024\u00a0px', say: 'You take one photo of the shopping.', tone: 'input', col: 0, row: 0, modes: ['photo'] },
          { id: 'barcode', label: 'Barcode', note: 'The phone’s camera reads it', detail: 'EAN and UPC', say: 'The phone’s camera reads a barcode.', tone: 'input', col: 0, row: 0, modes: ['barcode'] },
          { id: 'api', label: 'Backend', note: 'FastAPI asks the right service', detail: 'FastAPI', say: 'The backend asks the right service.', tone: 'input', col: 1, row: 1 },
          { id: 'vlm', label: 'GPT-5.2', note: 'Names each item and its amount', detail: 'OpenAI, JSON reply', live: 'red bell pepper', say: 'GPT-5.2 names each item in the photo and its amount.', tone: 'draft', col: 2, row: 0, service: true, modes: ['photo'] },
          { id: 'off', label: 'Open Food Facts', note: 'Looks up the barcode', detail: 'one item, 100 g unless changed', say: 'Open Food Facts looks the product up.', tone: 'draft', col: 2, row: 0, service: true, modes: ['barcode'] },
          { id: 'expiry', label: 'Expiry', note: 'A date from a shelf\u2011life table', detail: 'by category and storage', steps: ['category and unit tidied', 'expiry predicted'], live: 'Expires: 2027\u201101\u201101', say: 'Each item gets an expiry date from a shelf-life table.', tone: 'draft', col: 3, row: 1 },
          { id: 'review', label: 'Review', note: 'Drafts until you confirm them', detail: 'one confirm route', steps: ['edit if wrong', 'confirm or skip'], live: '5 item(s) added to inventory!', say: 'Everything stays a draft until you confirm it.', tone: 'confirmed', col: 4, row: 0, focal: true },
          { id: 'inventory', label: 'Inventory', note: 'What goes off first on top', detail: 'PostgreSQL, confirmed items only', live: '3 expiring soon', say: 'Confirmed items go into the inventory, sorted by expiry.', tone: 'confirmed', col: 4, row: 1 },
          { id: 'recipes', label: 'Recipe ideas', note: 'GPT\u20114o mini cooks with what expires first', detail: 'OpenAI, gpt\u20114o\u2011mini', live: 'Uses chicken and spinach expiring in 2 days', say: 'GPT-4o mini suggests recipes that use what expires first.', tone: 'confirmed', col: 4, row: 2 },
        ],
        edges: [
          ['photo', 'api'],
          ['barcode', 'api'],
          ['api', 'vlm'],
          ['api', 'off'],
          ['vlm', 'expiry'],
          ['off', 'expiry'],
          ['expiry', 'review'],
          ['review', 'inventory'],
          ['inventory', 'recipes'],
        ],
        phone: { review: { col: 0, row: 4 }, inventory: { col: 0, row: 5 }, recipes: { col: 0, row: 6 } },
      }),
      technical:
        'My first plan was to train my own classifier. EfficientNetB0 scored 99.75% on 18,141 test images from public datasets, so I tested it on real photos. I took 120 in a real kitchen and compared three approaches. A YOLOv8 detector with that classifier naming each item scored F1 0.547, the detector alone 0.603 and a vision-language model 0.900. All of that model’s false positives were grapes, counted one by one where my labels count the bunch. So the app sends the photo to that model and keeps its answer as drafts until the user confirms them.',
    },
    tables: [
      {
        title: 'Results on 120 kitchen photos',
        headers: ['Pipeline', 'F1, clean photos', 'Worst drop when damaged', 'Time per photo'],
        rows: [
          ['GPT-5.2', '0.900', '0.034', '2.3 to 10.7 s'],
          ['YOLOv8s, 14 classes', '0.603', '0.350', '0.2 to 0.5 s'],
          ['YOLOv8s + EfficientNetB0', '0.547', '0.180', '0.9 to 1.3 s'],
        ],
      },
    ],
  },
})
