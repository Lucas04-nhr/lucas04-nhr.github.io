---
title: Feature Descriptors and Photometric Stereo
createTime: 2026/12/05 19:30:00
permalink: /blog/ku-vip-feature-descriptors-photometric-stereo/
excerpt: How interest points are described and matched with patches, SIFT and HOG, and how photometric stereo recovers surface normals and albedo from images taken under different lights, with RANSAC for robust estimation.
tags:
  - KU
  - Vision and Image Processing
series: ku-vision-and-image-processing
---

This note covers two topics that look unrelated at first. The first completes the feature pipeline: after detecting interest points, how do we describe them so that the same point can be found again in another image? The second moves from geometry to light: if the camera stays fixed and only the lighting changes, how much can the brightness of a pixel tell us about the shape of the surface?

Both topics share one practical lesson. Real data contains measurements that break the model, and a large part of the work is deciding which measurements to trust.

## From detection to matching {#detection-to-matching}

### Which detector to use {#which-detector}

Interest point detectors are evaluated by **recall**, the share of detected points that have a correct potential match in the other image, and by the **receiver operating characteristic (ROC)** curve, which plots the true positive rate against the false positive rate. The **area under the curve (AUC)** summarises it: close to 1 means a matched pair is very likely to be a correct match.

Two results are worth remembering. Changes in lighting disturb detectors more than changes in viewing position (angle and scale). Across several benchmarks, Harris corner variants and the Difference of Gaussians (DoG) blob detector used by SIFT perform best, while MSER, FAST and Hessian–Laplace variants do less well.

### The matching pipeline {#matching-pipeline}

Matching is a three-stage process. The diagram below shows the order: a detector finds points, a descriptor turns the neighbourhood of each point into a vector, and matching pairs vectors that are close.

```mermaid
flowchart LR
  A["Image pair"] --> B["Detect interest points<br>(Harris, DoG)"]
  B --> C["Describe each point<br>(patch, SIFT, ...)"]
  C --> D["Match similar<br>descriptors"]
  D --> E["Correspondences"]

  classDef primary fill:#2f8fbf29,stroke:#2f8fbf,stroke-width:1.5px;
  classDef secondary fill:#c8690f29,stroke:#c8690f,stroke-width:1.5px;
  class B,C,D primary;
  class E secondary;
```

A good **descriptor** is local, informative and insensitive to noise, brightness changes, rotation, perspective distortion and pixel quantisation. There is also a trade-off between size and power: compact descriptors are cheap to compare, but higher-dimensional ones usually discriminate better.

## Raw patches and normalised cross-correlation {#raw-patches}

The simplest descriptor is the patch itself. Two patches of equal size are compared pixel by pixel, for example with the sum of squared differences. This fails as soon as lighting changes. A lighting change can be modelled as an affine intensity transform $F' = aF + c$, with contrast $a$ and brightness offset $c$.

**Normalised cross-correlation (NCC)** removes both effects. Each patch is centred by its mean $\bar F$ and scaled by its standard deviation $\sigma_F$ over its $n$ pixels:

$$
\mathrm{NCC}(F_1, F_2) = \frac{1}{n} \sum_{i=1}^{n} \frac{(F_1(i) - \bar F_1)(F_2(i) - \bar F_2)}{\sigma_{F_1}\,\sigma_{F_2}}
$$

The result does not change under $F \mapsto aF + c$ with $a > 0$.

Patch size is chosen from the detection scale: resampling both patches to the same pixel size makes the comparison robust to scale. It is not robust to rotation or perspective, because a rotated patch differs from the original almost everywhere. SIFT addresses these weaknesses.

## SIFT: Scale Invariant Feature Transform {#sift}

SIFT builds each invariance into a separate step.

| Invariance | Where it comes from |
| --- | --- |
| Scale | The multi-scale DoG detector; the descriptor is computed at the detected scale $\tilde\sigma$ |
| Rotation | A dominant gradient orientation is assigned, and the descriptor is built relative to it |
| Translation (approximate) | The 4 × 4 grid of histograms tolerates shifts of up to about one cell (4 pixels) |
| Additive brightness | Gradients ignore constant offsets |
| Multiplicative contrast | Normalising the feature vector to unit length |
| Non-linear lighting (partial) | Clipping large entries at 0.2 and renormalising |

### Orientation assignment {#orientation-assignment}

At the detection scale, the gradient magnitude $m$ and orientation $\theta$ are computed around the point. An orientation histogram is built from the neighbourhood, where each sample is weighted by its magnitude and by a Gaussian window. The highest peak gives the main orientation. Every other peak above 80% of the highest one creates an additional descriptor with that orientation, so one location can yield several keypoints.

::: note Bin count
Some descriptions use a 32-bin orientation histogram. Lowe's original paper uses 36 bins of 10 degrees each. The idea is the same.
:::

### Building the 128-dimensional vector {#sift-vector}

Around the keypoint, rotated to its orientation, a 4 × 4 grid of cells is laid out. Each cell holds an 8-bin histogram of gradient orientations, weighted by magnitude and by a Gaussian window with standard deviation $1.5\tilde\sigma$. Samples are spread over neighbouring bins and neighbouring cells by linear interpolation, which avoids sudden jumps when a point moves slightly. Concatenating gives $4 \times 4 \times 8 = 128$ dimensions.

The vector is then normalised to unit length. Shadows and other non-linear lighting effects can create a few very large gradient magnitudes, so every entry above 0.2 is clipped to 0.2 and the vector is normalised again.

### Matching with the ratio test {#ratio-test}

SIFT vectors are compared with Euclidean distance. A match is accepted only if the nearest neighbour is clearly closer than the second nearest:

$$
\frac{d_{\text{best}}}{d_{\text{2nd best}}} \le 0.8
$$

::: tip Why a ratio and not a fixed distance
A fixed distance threshold does not work well because some descriptors are naturally far from everything. The ratio asks a different question: is this match clearly better than the alternatives? In repetitive structures such as windows on a facade, the two best candidates are similar, and the test rejects the match.
:::

### Limits and variants {#sift-limits}

SIFT does not handle strong perspective distortion (affine extensions exist but are slower), cast shadows, changes in light colour or reflective materials. It is also high-dimensional and redundant. Many variants exist, including GLOH, SURF, DAISY, PCA-SIFT, the colour versions (Opponent SIFT, CSIFT) and binary descriptors such as ORB, BRISK and FREAK.

Comparisons of descriptors should be read with caution. Detector and descriptor performance are hard to separate, and the results are not conclusive. ==SIFT is often the best but slow and hard to implement correctly; SURF is fast but its performance varies; binary descriptors are usually weaker.==

## HOG: describing a whole window {#hog}

**Histograms of Oriented Gradients (HOG)**, introduced by Dalal and Triggs in 2005, apply the SIFT idea to a whole detection window rather than to a point. The standard pedestrian detector uses a sliding 64 × 128 window:

1. For each pixel, take the gradient from the colour channel with the largest magnitude.
2. Divide the window into 8 × 8 pixel cells, each with a 9-bin orientation histogram.
3. Group cells into overlapping 16 × 16 blocks (2 × 2 cells, stride 8 pixels) and normalise each block with the same clip-and-renormalise step as SIFT.
4. Concatenate all blocks: $9 \times 4 \times (7 \times 15) = 3780$ dimensions.
5. Classify the vector, in the original work with a linear support vector machine (SVM).

HOG works well for upright people, but adapting it to other object classes is harder. The difference from SIFT is one of purpose: SIFT describes a point so it can be matched, HOG describes a region so it can be classified.

## Photometric stereo {#photometric-stereo}

Photometric stereo asks whether we can recover a 3D surface from images where only the lighting changes. The name explains the idea: light (*phōs*), measure (*metron*) and solid (*stereos*). **Photometric stereo (PS)**, introduced by Woodham in 1980, uses one fixed camera, one static scene and several lighting directions.

### Reflectance and Lambert's law {#lambert}

How a surface reflects light is described by the **bidirectional reflectance distribution function (BRDF)**: the ratio between the radiance leaving a point in one direction and the irradiance arriving from another. The full model is used in computer graphics, but vision needs something simpler. Here we restrict ourselves to opaque objects and the two standard extremes: specular (mirror-like) and diffuse (matte) surfaces.

A diffuse surface is rough at the micro-scale, so light bounces in all directions and part of it is absorbed. This leads to **Lambert's cosine law**:

$$
I(\mathbf p) = \rho(\mathbf x)\, \mathbf s \cdot \mathbf n(\mathbf x)
$$

Here $I$ is the observed intensity at pixel $\mathbf p$, $\rho \in [0, 1]$ is the **albedo** (how much light the material reflects), $\mathbf s$ is the light direction scaled by its intensity and $\mathbf n$ is the unit surface normal. The brightness depends only on the angle between light and surface, not on the viewing direction. Camera sensors respond almost linearly to light, so pixel values can be used directly.

Shadows break the law in two ways:

- **Self-shadow:** the surface faces away from the light ($\mathbf s \cdot \mathbf n \le 0$). This is still local and can be modelled as $I = \rho \max(\mathbf s \cdot \mathbf n, 0)$.
- **Cast shadow:** another part of the scene blocks the light. This is non-local, and Lambert's law, which only looks at one point, cannot describe it.

### Why one image is not enough {#shape-from-shading}

Horn's **shape from shading (SfS)** tries to recover the surface from a single image. With the surface written as a depth map $z(u, v)$ under an orthographic camera, the normal is

$$
\mathbf n = \frac{1}{\sqrt{|\nabla z|^2 + 1}} \begin{bmatrix} -z_u & -z_v & 1 \end{bmatrix}^{\top}
$$

Counting unknowns shows the problem. Per pixel, the normal has 2 degrees of freedom (three components with unit length) and the albedo has 1, so 3 in total. One image gives 1 equation, which leaves 2 undetermined. Assuming constant albedo removes one of them but is usually wrong, and SfS can then reconstruct the wrong shape.

### Woodham's solution {#woodham}

Woodham's idea is to keep the camera and scene fixed and take $k$ images under $k$ known, distant (parallel) light sources. Each image adds one equation per pixel. Writing $\mathbf m = \rho \mathbf n$ turns the problem into a linear system:

$$
\underbrace{\begin{bmatrix} I_1 \\ \vdots \\ I_k \end{bmatrix}}_{\mathbf I} = \underbrace{\begin{bmatrix} \mathbf s_1^{\top} \\ \vdots \\ \mathbf s_k^{\top} \end{bmatrix}}_{S}\, \mathbf m, \qquad \rho = \lVert \mathbf m \rVert, \quad \mathbf n = \frac{\mathbf m}{\lVert \mathbf m \rVert}
$$

At least 3 lights are needed, and they must not be coplanar. If they all lie in one plane, $S$ has rank 2 and the component of $\mathbf m$ perpendicular to that plane cannot be recovered. With exactly 3 non-coplanar lights, $\mathbf m = S^{-1}\mathbf I$. With more, the system is overdetermined and is solved in the least-squares sense with the **Moore–Penrose pseudo-inverse**, $\mathbf m = S^{\dagger}\mathbf I$, available as `numpy.linalg.pinv`.

The full method is shown below. The estimation of $\mathbf m$, $\rho$ and $\mathbf n$ runs per pixel; the depth map comes from integrating the normal field.

```mermaid
flowchart TD
  A["k images, k known lights"] --> B["Per pixel: solve I = S m<br>(pseudo-inverse or RANSAC)"]
  B --> C["Albedo ρ = |m|"]
  B --> D["Normal n = m / |m|"]
  D --> E["Optional: smooth normal field"]
  E --> F["Integrate normals to depth z"]
  C --> G["Render surface with albedo"]
  F --> G

  classDef primary fill:#2f8fbf29,stroke:#2f8fbf,stroke-width:1.5px;
  classDef secondary fill:#c8690f29,stroke:#c8690f,stroke-width:1.5px;
  classDef neutral fill:#7d859029,stroke:#7d8590;
  class B,C,D primary;
  class E neutral;
  class F,G secondary;
```

### What goes wrong in practice {#what-goes-wrong}

The model fails for several reasons: measurement noise in the camera, nearly coplanar lights, specular highlights on shiny materials (Lambert's law only holds for matte surfaces), and cast shadows or penumbra that are not fully black. The pseudo-inverse treats every equation equally, so one highlight or shadow distorts the estimate for that pixel.

Two remedies can be compared:

:::: card-grid

::: card title="Equation selection" icon="mdi:filter-outline"

Per pixel, pick three good measurements: not too dark (shadow) and not too bright (saturation or highlight), with lights chosen so that $\det S_{abc}$ is large. This gives the best system for each pixel, but needs intensity thresholds, is harder to code, and neighbouring pixels may use different lights.

:::

::: card title="Pseudo-inverse" icon="mdi:sigma"

Uses all $k$ equations. It is simple and, for very large $k$ (hundreds or thousands of images), statistically very good, because outliers are averaged out. For small $k$, it cannot tell good measurements from bad ones.

:::

::::

## RANSAC for robust estimation {#ransac}

**RANSAC (random sample consensus)**, from Fischler and Bolles (1981), is a standard method for robust estimation. The idea: if the data contains enough inliers, random samples will eventually consist only of inliers, and a model fitted to such a sample will agree with many other data points.

For 2D line fitting, the loop is:

::: steps

1. **Sample a minimal set.**

   Pick two points at random and compute the line through them.

2. **Count the consensus.**

   For every point, compute the squared residual $r_i$. Points with $r_i < \tau$ are inliers, the rest are outliers.

3. **Repeat and keep the best.**

   After many trials, keep the model with the most inliers.

4. **Refit on the inliers.**

   Re-estimate the model by least squares using only the inliers of the best model.

:::

The number of trials follows from the inlier fraction $w$ and the minimal sample size $n$. To draw at least one all-inlier sample with probability $z$, we need about

$$
N \approx \frac{\log(1 - z)}{\log(1 - w^{n})}
$$

trials. $w$ is unknown at the start, but each trial's inlier count gives a lower bound that can update $N$ as the algorithm runs. The result depends strongly on the threshold $\tau$.

In photometric stereo, each pixel is a separate RANSAC problem. The data are the $k$ pairs $(\mathbf s_i, I_i)$, the model is $\mathbf m$ with $I_i \approx \mathbf s_i^{\top}\mathbf m$, and the minimal sample is 3 lights. If the three chosen lights are nearly coplanar, the sample is rejected and drawn again. Highlights and shadows then appear as outliers instead of pulling the solution away.

## Smoothing the normal field {#normal-smoothing}

Integrating a noisy normal field gives a noisy surface. Ordinary Gaussian smoothing does not work directly, because the averaged vectors would no longer have unit length. Instead, the normal field can be smoothed with a method adapted to unit vectors, for example one based on a partial differential equation.

## Takeaways {#takeaways}

The two topics solve different problems with the same habits. A descriptor or a reflectance model is useful only when we know which changes it ignores: SIFT is built step by step to ignore scale, rotation and affine lighting, and Lambert's law ignores the viewing direction but not specularities or cast shadows. When the data breaks those assumptions, the answer is not a better formula but a better choice of what to trust: the ratio test for matches, equation selection or RANSAC for lighting measurements. ==In both cases, deciding which measurements to trust matters as much as the model itself.==

Further reading: Lowe's SIFT paper, Horn's work on shape from shading (1970, 1975), Woodham's photometric stereo paper (1980) and Fischler and Bolles on RANSAC (1981).
