import { defineFlow, defineProject } from './schema'

export default defineProject({
  title: 'CNN Architecture Comparison',
  description: 'Three image classifiers compared on the same 120,842 fruit and vegetable photos, to pick one for my SnapShelf research.',
  tags: ['Jupyter Notebook', 'Python', 'TensorFlow', 'Deep Learning'],
  link: 'https://github.com/omorros/SnapShelf/tree/main/research/01-cnn-comparison',
  slug: 'deep-learning-cnn-comparison',
  lastModified: '2026-12-25',
  category: 'personal',
  date: '2026-01',
  endDate: '2026-04',
  caseStudy: {
    story: {
      insight: 'The small model tied one five times its size.',
      facts: [
        { label: 'Stack', value: 'Python, TensorFlow, Keras, scikit-learn, Google Colab' },
        { label: 'Dataset', value: '120,842 images, 14 classes' },
      ],
      context: 'Bigger image models usually score higher but cost more to store and run. For my dissertation, the research behind SnapShelf, I needed one to name the food in kitchen photos. This experiment picked it.',
      flow: defineFlow({
        tones: {
          images: { mark: 'dot' },
          splits: { mark: 'dot' },
          scores: { mark: 'dot' },
        },
        nodes: [
          { id: 'kaggle', label: 'Kaggle datasets', note: 'Three public sets, merged', live: '163,316 images', say: 'Three public fruit and vegetable datasets from Kaggle are merged.', tone: 'images', col: 0, row: 1, service: true },
          { id: 'dedup', label: 'Remove copies', note: 'SHA-256 finds identical files', steps: ['42,474 copies removed'], live: '120,842 left', say: 'Every identical file is removed before anything is split.', tone: 'images', col: 1, row: 1 },
          { id: 'split', label: 'Split', note: 'Training, validation and test', live: '18,141 test images', say: 'The photos are split by class into training, validation and test sets.', tone: 'splits', col: 2, row: 1 },
          { id: 'custom', label: 'Custom CNN', note: 'Built from scratch', live: '98.34%', say: 'Three models train on the same photos and take the same test.', tone: 'scores', col: 3, row: 0 },
          { id: 'effnet', label: 'Efficient\u00adNetB0', note: 'Pretrained on ImageNet', live: '99.75%', tone: 'scores', col: 3, row: 1 },
          { id: 'resnet', label: 'ResNet‑50', note: 'Pretrained on ImageNet', live: '99.77%', tone: 'scores', col: 3, row: 2 },
          { id: 'pick', label: 'Choice', note: 'The top two tie, so size decides', live: 'Efficient\u200bNetB0', say: 'The two pretrained models tie on accuracy, so the smaller one wins.', tone: 'scores', col: 4, row: 1, focal: true },
        ],
        edges: [
          ['kaggle', 'dedup'],
          ['dedup', 'split'],
          ['split', 'custom'],
          ['split', 'effnet'],
          ['split', 'resnet'],
          ['custom', 'pick'],
          ['effnet', 'pick'],
          ['resnet', 'pick'],
        ],
        // Three models in one row are too narrow on a phone to keep their
        // names whole. The two baselines share a row, and EfficientNetB0 sits
        // under the gap between them, where the line from Split comes down
        // and the lines from the other two pass it on either side.
        phone: {
          custom: { col: 0, row: 3 },
          resnet: { col: 1, row: 3 },
          effnet: { col: 0.5, row: 4 },
          pick: { col: 0, row: 5 },
        },
      }),
      technical:
        'The three Kaggle sets overlapped, so a random split would have put copies of training photos in the test set. I hashed every file and removed 42,474 exact copies before splitting. The two pretrained models then tied, with overlapping 95% confidence intervals, so I picked EfficientNetB0 because it is five times smaller. But most of the dataset is clean studio photos. In the next experiment, on real kitchen photos, the pipeline using it scored an F1 of only 0.547.',
    },
    tables: [
      {
        title: 'Results on 18,141 test images',
        // A soft hyphen lets the one long header break on a 320px phone.
        headers: ['Model', 'Accuracy', 'Param\u00adeters', 'Size'],
        rows: [
          ['Custom CNN', '98.34%', '4.96M', '56.9 MB'],
          ['EfficientNetB0', '99.75%', '4.07M', '40.0 MB'],
          ['ResNet-50', '99.77%', '24.13M', '211.0 MB'],
        ],
      },
    ],
  },
})
