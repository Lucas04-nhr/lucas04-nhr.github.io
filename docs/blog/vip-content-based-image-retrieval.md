---
title: Content-Based Image Retrieval with Bags of Visual Words
createTime: 2026/12/28 13:48:17
permalink: /blog/ku-vip-content-based-image-retrieval/
excerpt: How local descriptors are clustered into a visual vocabulary, how images become histograms of visual words, and how tf-idf weighting and histogram distances rank a database against a query image.
tags:
  - KU
  - Vision and Image Processing
series: ku-vision-and-image-processing
---

Searching for images by text depends on the words attached to them. That fails when the query is ambiguous (*apple* is a fruit and a company), when annotations are missing, or when the image is hard to describe in words at all. **Content-based image retrieval (CBIR)** uses the image itself as the query: given one image, return the images in a database whose content is most similar.

The content could be intensity, colour, texture or shape, measured over the whole image or locally. This note follows one classical design, the **bag of visual words (BoW)**, which borrows its central idea from text search.

## From text to visual words {#visual-words}

Count the words in two documents, ignore very common ones such as *the* and *of*, and the counts already say a lot about the topic. A text on cardiac imaging repeats *heart*, *disease* and *motion*; a text on an election repeats *president*, *speech* and *state*. Grammar and word order are lost, yet the two distributions are clearly different. Variants of a word, such as *election* and *electoral*, are grouped before counting.

The same recipe works for images once we decide what a word is. Local descriptors are the natural candidates, and SIFT is the usual choice (see [Feature Descriptors and Photometric Stereo](/blog/ku-vip-feature-descriptors-photometric-stereo/)). One image typically gives between 1,000 and 100,000 descriptors. No two are identical, so similar descriptors must be grouped, just like *election* and *electoral*. Each group becomes one **visual word**.

The full system has an offline part, which learns the words and indexes the database, and an online part, which answers a query. Both use the same vocabulary.

```mermaid
flowchart TD
  A["Training images"] --> B["Local descriptors<br>(SIFT)"]
  B --> C["Cluster descriptors<br>(K-means)"]
  C --> D["Vocabulary of<br>K visual words"]
  E["Database images"] --> F["Histogram of words<br>per image"]
  D --> F
  G["Query image"] --> H["Histogram of words"]
  D --> H
  F --> I["Compare and rank"]
  H --> I

  classDef primary fill:#2f8fbf29,stroke:#2f8fbf,stroke-width:1.5px;
  classDef secondary fill:#c8690f29,stroke:#c8690f,stroke-width:1.5px;
  classDef neutral fill:#7d859029,stroke:#7d8590;
  class B,C,D primary;
  class F,H,I secondary;
  class A,E,G neutral;
```

### What to sample and describe {#sampling}

Two choices come before any clustering:

- **Where to sample:** at interest points such as blobs and corners, on a regular grid, or over larger areas such as segments.
- **How to describe each sample:** with a coded spatial layout of gradients (SIFT-like), colour histograms, or texture elements (**textons**).

The descriptor has to be discriminative and still robust to irrelevant changes. Standard SIFT works on grey values, so colour information is lost unless it is added separately.

## Building the vocabulary {#vocabulary}

Descriptors are collected from a set of training images and clustered. The representative of each cluster is a visual word, and the set of all words is the **vocabulary** or **codebook**. A good clustering has small distances within clusters and large distances between them, which only makes sense with a suitable distance measure.

### K-means clustering {#k-means}

Given $n$ descriptors $x_1, \dots, x_n \in \mathbb{R}^d$, **K-means** looks for a partition into $K$ subsets $S_1, \dots, S_K$ that minimises the **distortion**

$$
D = \sum_{i=1}^{K} \sum_{x_j \in S_i} \lVert x_j - \mu_i \rVert^2, \qquad
\mu_i = \frac{1}{|S_i|} \sum_{x_j \in S_i} x_j.
$$

The means $\mu_i$ are the visual words. The standard method is **Lloyd's algorithm**:

::: steps

1. **Initialise.**

   Choose $K$ candidate means, for example at random.

2. **Assign.**

   Assign each descriptor to the cluster with the closest mean.

3. **Update.**

   Recompute each mean from the descriptors assigned to it.

4. **Repeat until stable.**

   Alternate assignment and update until the distortion no longer changes significantly.

:::

Neither step can increase $D$, and there are only finitely many partitions, so the algorithm always converges. It may be slow, and it may stop in a local minimum. The usual remedy is to run it from several initialisations and keep the result with the lowest distortion.

### Choosing K {#choosing-k}

K-means needs $K$ in advance, and there is no easy way to find the best value. If $K$ is too small, different structures share a word and the vocabulary cannot model the data. If $K$ is too large, the vocabulary overfits, and small variations of the same structure fall into different words. The distortion on the training data tends to fall smoothly as $K$ grows, often without a clear bend that marks the right value. For low-dimensional data a plot can help; for 128-dimensional SIFT vectors it cannot.

For image retrieval, $K$ is normally in the thousands, and an exact optimum is neither needed nor easy to find.

### Other clustering methods {#other-clustering}

::: table title="Alternatives to K-means" align="center"

| Method | Idea | Number of clusters |
| --- | --- | --- |
| Minimum spanning tree | Connect all points with a shortest tree, then remove the longest edges | $K$ clusters after removing $K - 1$ edges |
| Hierarchical clustering | Group points by proximity into a binary tree and cut it at a distance threshold | Follows from the threshold |
| Mixture models | Assume $K$ distributions generated the data and fit them with expectation–maximisation (EM) | Fixed in advance |

:::

## Images as histograms of words {#bag-of-words}

With the vocabulary fixed, every image is described in the same way: compute its descriptors, assign each one to the closest word, and count how often each word occurs. Assigning to the closest word means that each word owns a **Voronoi cell** of descriptor space, and every descriptor in that cell is treated as the same word.

The result is a histogram with $K$ entries, whatever the image size or the number of descriptors. Dividing by the total count turns it into **term frequencies (tf)**, so that images with many and few descriptors can be compared.

The name *bag* is literal: the words are thrown in without their positions. ==A bag of words records which local structures occur and how often, but not where they are.== Two images with the same parts in a different arrangement get the same histogram, so the representation is misleading whenever the spatial layout carries the meaning.

## Comparing and ranking images {#ranking}

### Common words {#common-words}

The simplest similarity counts how many words two images share. It is cheap, and it can be restricted to a chosen subset of words, but it ignores how often each word occurs.

### Histogram distances {#histogram-distances}

Let $v$ and $w$ be two normalised histograms with entries $v_i$ and $w_i$. Common measures are:

::: table title="Measures for comparing normalised histograms" align="center"

| Measure | Definition | Notes |
| --- | --- | --- |
| Euclidean distance | $\sqrt{\sum_i (v_i - w_i)^2}$ | Simple; large bins dominate |
| Bhattacharyya distance | $-\ln \sum_i \sqrt{v_i w_i}$ | The sum measures overlap and is 1 for identical histograms |
| Kullback–Leibler divergence | $\sum_i v_i \ln \dfrac{v_i}{w_i}$ | Not symmetric; undefined when $w_i = 0$ and $v_i > 0$ |
| $\chi^2$ distance | $\sum_i \dfrac{(v_i - w_i)^2}{v_i + w_i}$ | Differences count relative to bin size; skip bins empty in both |
| Earth mover's (Wasserstein) distance | Minimum cost of moving one histogram into the other | Uses distances between bins; more expensive |

:::

The Kullback–Leibler divergence $D_{KL}$ is not a true distance, but it can be made symmetric by averaging both directions, $\tfrac{1}{2}\left(D_{KL}(v \,\|\, w) + D_{KL}(w \,\|\, v)\right)$. Empty bins are normal here, because a vocabulary of thousands of words leaves many entries at zero, so a small constant is usually added to every bin first.

### Weighting words with tf-idf {#tf-idf}

Some words are common in the whole collection, not just in one image. They say little about any particular image. The **inverse document frequency (idf)** reduces their influence. For a word $w$ in a collection of $N$ images, of which $n_w$ contain the word,

$$
\operatorname{idf}_w = \log \frac{N}{n_w}.
$$

The version without the logarithm is also used, but the logarithm has a useful property: a word that appears in every image gets weight zero. The **tf-idf** weight multiplies the two parts,

$$
\text{tf-idf}_{w,d} = \operatorname{tf}_{w,d} \times \operatorname{idf}_w.
$$

The term frequency is local to image $d$, while the idf is one global weight per word, computed once for the collection. A word scores high when it is frequent in this image and rare elsewhere.

A query $q$ and a database image $d$ are then compared by the angle between their weighted vectors:

$$
\theta(d, q) = \arccos \frac{v_d \cdot v_q}{\lVert v_d \rVert \, \lVert v_q \rVert}.
$$

A small angle means similar images. In practice only the cosine is computed, because it gives the same ranking with the order reversed: the largest cosine is the best match.

## Evaluating a retrieval system {#evaluation}

A vocabulary is learned from data, so it can overfit like any other model. An error on the training images that is clearly lower than the error on new images is the usual sign, often caused by too little training data or too complex a model.

- **Keep a separate test set.** It must not be used for tuning. Choices such as $K$ or the distance measure belong on a validation part split off from the training data.
- **Use cross-validation when data is limited.** Split the data into, say, 10 parts, train on 9 and test on the remaining one, repeat for every part, and average the error.

## Takeaways {#takeaways}

The bag of visual words turns a set of unordered, variable-length descriptors into one fixed-length vector, and that makes images searchable with tools from text retrieval. The same vector also works as input for object classification and recognition.

Each step discards something on purpose. Descriptors ignore lighting and rotation, clustering ignores small differences between descriptors, and the histogram ignores position. ==The last loss is the main limitation: BoW cannot tell a correct arrangement of parts from a scrambled one,== so methods that need spatial layout have to add it back.
