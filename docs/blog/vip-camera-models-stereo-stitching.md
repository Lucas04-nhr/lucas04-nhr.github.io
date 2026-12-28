---
title: Camera Models, Stereo and Image Stitching
createTime: 2026/12/28 13:48:18
permalink: /blog/ku-vip-camera-models-stereo-stitching/
excerpt: Homogeneous coordinates and the camera matrix, linear calibration with SVD, triangulation, stereo correspondence and epipolar geometry, and homographies for rectification and stitching.
tags:
  - KU
  - Vision and Image Processing
series: ku-vision-and-image-processing
---

A single photograph loses depth: every point along a ray through the optical centre lands on the same pixel. Two views of the same scene can recover it, provided we know how each camera maps the world to pixels and which pixels show the same physical point. This note covers both parts, first the camera model and its calibration, then correspondence, epipolar geometry and stitching.

Almost all of it uses the same algebra. With homogeneous coordinates, projection becomes a matrix product, and calibration, triangulation and homography estimation all become a linear system of the form $A\mathbf x = 0$.

## Perspective projection {#perspective-projection}

The **pinhole camera** projects a scene point $(X, Y, Z)$, given in camera coordinates, through the optical centre onto a plane at focal length $f$. Similar triangles give

$$
x = f\frac{X}{Z} + c_x, \qquad y = f\frac{Y}{Z} + c_y,
$$

where $(c_x, c_y)$ is the **principal point**, the pixel where the optical axis meets the image. Adding it moves the origin to a corner of the image, so that pixel indices are not negative.

### Vanishing points and lines {#vanishing-points}

Perspective does not preserve lengths, angles or parallelism. Images of parallel lines meet at a common **vanishing point**, which depends only on the direction of the lines and not on their position. The vanishing points of all directions within a plane lie on one line, the **vanishing line**; for the ground plane this is the horizon.

Vanishing points carry 3D information. If the density of a texture can be measured, the directions in which it changes most and least give an estimate of the vanishing line, and from it the orientation of the textured surface.

## Homogeneous coordinates {#homogeneous-coordinates}

The division by $Z$ makes projection non-linear. **Homogeneous coordinates** remove this problem by adding one coordinate and ignoring overall scale:

$$
(x, y) \mapsto \begin{bmatrix} x \\ y \\ 1 \end{bmatrix}, \qquad
\begin{bmatrix} x \\ y \\ w \end{bmatrix} \mapsto \left(\frac{x}{w}, \frac{y}{w}\right).
$$

Geometrically, a 2D point becomes the line through the origin and the point $(x, y, 1)$ in 3D. All non-zero multiples of a vector represent the same point. A vector with $w = 0$ has no ordinary counterpart: it is a point at infinity, which can now be handled like any other point. 3D points work the same way with four coordinates.

Projection is then linear up to scale:

$$
\begin{bmatrix} fX \\ fY \\ Z \end{bmatrix} =
\begin{bmatrix} f & 0 & 0 & 0 \\ 0 & f & 0 & 0 \\ 0 & 0 & 1 & 0 \end{bmatrix}
\begin{bmatrix} X \\ Y \\ Z \\ 1 \end{bmatrix}.
$$

The division is postponed to the very end, when the result is converted back to pixels.

## The camera matrix {#camera-matrix}

A real setup involves several coordinate systems: the 3D world, the 3D frame attached to the camera, the image plane, and the pixel grid. The **camera matrix** combines the steps between them:

$$
M = K\,[R \mid \mathbf t], \qquad
K = \begin{bmatrix} f_x & s & c_x \\ 0 & f_y & c_y \\ 0 & 0 & 1 \end{bmatrix}.
$$

A world point $\mathbf U = (X, Y, Z, 1)^\top$ projects to $\mathbf x \sim M\mathbf U$, where $\sim$ means equal up to scale.

::: table title="Parameters of the camera matrix" align="center"

| Group | Parameters | Count |
| --- | --- | --- |
| Intrinsic ($K$) | Effective focal lengths $f_x, f_y$ | 2 |
| Intrinsic ($K$) | Principal point $c_x, c_y$ | 2 |
| Intrinsic ($K$) | Skew $s$, often assumed to be zero | 1 |
| Extrinsic | Rotation $R$ | 3 |
| Extrinsic | Translation $\mathbf t$ | 3 |

:::

The effective focal lengths are $f$ multiplied by the pixel scale in each direction. The total is 11, which matches the matrix: $M$ has 12 entries, but its overall scale is arbitrary.

The rotation can be built from three rotations about the coordinate axes. Their order matters, because matrix products do not commute, but any order can represent any 3D rotation with suitable angles.

## Calibration as a linear problem {#calibration}

**Geometric calibration** estimates the camera matrix. The 11 parameters cannot be found directly with linear algebra, because some of them are multiplied together. The entries of $M$ can. Let $\mathbf m_i^\top$ be row $i$ of $M$. For a known 3D point $\mathbf U$ seen at pixel $(x, y)$,

$$
x\,\mathbf m_3^\top \mathbf U = \mathbf m_1^\top \mathbf U, \qquad
y\,\mathbf m_3^\top \mathbf U = \mathbf m_2^\top \mathbf U.
$$

Both equations are linear in the 12 unknowns, so each point adds two rows to a system $A\mathbf m = 0$:

$$
\begin{bmatrix}
\mathbf U^\top & \mathbf 0^\top & -x\,\mathbf U^\top \\
\mathbf 0^\top & \mathbf U^\top & -y\,\mathbf U^\top
\end{bmatrix}
\begin{bmatrix} \mathbf m_1 \\ \mathbf m_2 \\ \mathbf m_3 \end{bmatrix} = \mathbf 0.
$$

Six points are enough for 11 unknowns, but many more are used in practice to reduce the effect of noise. They come from an object with known geometry and must not all lie in one plane. The intrinsic and extrinsic parameters are then recovered from $M$. Other methods use vanishing points, and non-linear methods are more accurate than this linear one.

### Solving Ax = 0 with SVD {#svd}

The trivial solution $\mathbf x = 0$ is useless, so we look for a unit vector that makes $\lVert A\mathbf x \rVert$ as small as possible. The **singular value decomposition (SVD)** writes

$$
A = U D V^\top,
$$

where $U$ and $V$ have orthonormal columns and $D$ is diagonal with non-negative singular values in decreasing order. With perfect data the smallest singular value is zero. With noise it is only small. In both cases ==the solution is the last column of $V$==.

```python
import numpy as np

def solve_homogeneous(A):
    """Unit vector x that minimises ||Ax||."""
    _, _, Vt = np.linalg.svd(A)
    return Vt[-1]          # NumPy returns V transposed, so take the last row
```

## Depth from two views {#depth}

### Parallel cameras {#parallel-cameras}

The simplest stereo setup has two identical cameras with parallel optical axes, separated by a **baseline** $B$ along the $x$-axis. A scene point then appears on the same row in both images, and only its column changes. The shift $d = x_L - x_R$ is the **disparity**, and

$$
Z = \frac{fB}{d}.
$$

Nearby points move a lot between the views and distant points hardly move. The same formula shows why distant depth is unreliable: when $d$ is small, an error of one pixel changes $Z$ a lot.

### Linear triangulation {#triangulation}

For two calibrated cameras in general position, with matrices $M_L$ and $M_R$, each image point again gives two linear equations, this time with the 3D point $\mathbf U$ as the unknown:

$$
\begin{bmatrix}
x_L\,\mathbf m_{3L}^\top - \mathbf m_{1L}^\top \\
y_L\,\mathbf m_{3L}^\top - \mathbf m_{2L}^\top \\
x_R\,\mathbf m_{3R}^\top - \mathbf m_{1R}^\top \\
y_R\,\mathbf m_{3R}^\top - \mathbf m_{2R}^\top
\end{bmatrix} \mathbf U = \mathbf 0.
$$

This is another $A\mathbf x = 0$ problem with the same SVD solution. If the camera matrices are unknown, a reconstruction is still possible, but only up to a projective transformation. Triangulation works on single points and knows nothing about surfaces, and areas visible in only one image cannot be reconstructed at all.

## The correspondence problem {#correspondence}

Triangulation assumes that we know which pixels belong together. Finding these pairs is the hard part of stereo:

- corresponding points do not have equal intensities, and perspective changes local geometry such as orientation;
- **occlusion** hides some areas in one of the images;
- regions without texture give nothing to match.

### Constraints reduce the search {#constraints}

The number of possible matchings also explodes. For $n$ points on each of two corresponding lines, the count depends on what we assume:

::: table title="Possible matchings of n points against n points" align="center"

| Assumption | Number of matchings | $n = 4$ |
| --- | --- | --- |
| None | $2^{n^2}$ | 65,536 |
| Each point matches at most one other | $\sum_{i=0}^{n} \binom{n}{i}^2 i!$ | 209 |
| Every left point matches exactly one right point, one to one | $n!$ | 24 |
| At most one match, and the order is preserved | $\binom{2n}{n}$ | 70 |
| All points match and the order is preserved | $1$ | 1 |

:::

Stereo methods therefore rely on simplifying assumptions: corresponding intensities are similar or correlated, surfaces are solid and textured, each point has a unique match, points keep their order along the line, and the disparity changes slowly. For human vision, the limit on the **disparity gradient** is about 1; steeper changes cannot be fused.

::: warning These are assumptions, not facts
Occlusions and depth discontinuities exist in almost every real scene. The ordering assumption also fails when a thin object stands in front of a distant background, which is the situation in the double nail illusion.
:::

### Feature-based and area-based matching {#matching-methods}

:::: card-grid

::: card title="Feature-based (sparse)" icon="mdi:vector-point"

Detect interest points, describe them (for example with SIFT), match the most similar descriptors, and remove matches that violate the epipolar geometry. It is fast, reliable and tolerates large displacements, but gives depth only at scattered points.

:::

::: card title="Area-based (dense)" icon="mdi:grid"

Compare a window around each pixel with windows along the corresponding line in the other image, usually with normalised cross-correlation. It gives a dense disparity map, but is sensitive to noise, more expensive, and works only for limited displacements.

:::

::::

Single pixels are too ambiguous, so area-based methods use windows of, say, 7 × 7 or 13 × 13 pixels. The size is a trade-off: a small window keeps detail but gives a noisy map, while a large one is smoother but loses detail and suffers more from occlusions and perspective distortion.

### Coarse to fine {#coarse-to-fine}

Disparities can reach several hundred pixels, which makes a full search slow and error-prone. An **image pyramid** helps: smooth and downsample repeatedly, match at the coarsest level, and use the result to limit the search at the next level. With enough levels, the work per point grows with the logarithm of the search range instead of the range itself. The extra storage is small, because each level has a quarter of the pixels of the one before:

$$
1 + \frac{1}{4} + \frac{1}{16} + \cdots < \frac{4}{3}.
$$

## Epipolar geometry {#epipolar-geometry}

The geometry of two cameras reduces the search for a match from the whole image to a line. Let $O_L$ and $O_R$ be the camera centres and $P$ a scene point.

- The **baseline** connects $O_L$ and $O_R$.
- The **epipolar plane** contains the baseline and $P$.
- The **epipolar lines** are the intersections of this plane with the two images. They always come in corresponding pairs.
- The **epipoles** are the intersections of the baseline with the image planes. Each one is the image of the other camera's centre.

Whatever the depth of $P$, its image in the right camera lies on the epipolar line that belongs to its image in the left camera.

### The essential matrix {#essential-matrix}

Let $P_L$ and $P_R$ be the coordinates of the same point in the two camera frames, related by $P_R = R(P_L - T)$. The vectors $P_L$, $T$ and $P_L - T$ all lie in the epipolar plane, so

$$
(P_L - T)^\top (T \times P_L) = 0.
$$

The cross product can be written as a matrix product, $T \times P_L = S P_L$, with

$$
S = \begin{bmatrix} 0 & -T_z & T_y \\ T_z & 0 & -T_x \\ -T_y & T_x & 0 \end{bmatrix}.
$$

Substituting $P_L - T = R^\top P_R$ gives

$$
P_R^\top E\, P_L = 0, \qquad E = RS.
$$

$E$ is the **essential matrix** (Longuet-Higgins, 1981). $S$ is antisymmetric and has rank 2, so $E$ has rank 2 as well.

### The fundamental matrix {#fundamental-matrix}

The essential matrix works in camera coordinates. For pixels, insert $\mathbf p_L \sim K_L P_L$ and $\mathbf p_R \sim K_R P_R$:

$$
\mathbf p_R^\top F\, \mathbf p_L = 0, \qquad F = K_R^{-\top} E\, K_L^{-1}.
$$

$F$ is the **fundamental matrix**. Fixing $\mathbf p_L$ turns the equation into a line in the right image, $\mathbf l_R = F\mathbf p_L$, and this is the epipolar line. ==Once $F$ is known, matching is a one-dimensional search.==

$F$ has 9 entries, but its scale is arbitrary and $\det F = 0$, which leaves 7 degrees of freedom. It can be estimated from point correspondences alone, without calibration. The linear estimate is easy but not accurate, so it is normally followed by non-linear optimisation.

::: table title="What each level of knowledge gives" align="center"

| Known | What it allows |
| --- | --- |
| Point correspondences | Estimate $F$; restrict matching to epipolar lines; reconstruct up to a projective transformation |
| $F$, $K_L$ and $K_R$ | Compute $E$; recover $R$ and the direction of $T$; reconstruct up to scale |
| $F$, $K_L$, $K_R$ and the baseline length | Reconstruct in metric units |

:::

A third camera with known fundamental matrices makes matching more robust, because a candidate match has to agree with the epipolar lines from both other views.

### Rectification {#rectification}

In general, epipolar lines are slanted. **Rectification** reprojects both images onto a common plane parallel to the baseline, after which corresponding points lie on the same row and the parallel-camera formula applies. Each reprojection is a homography, the last tool in this note. Finding good ones is not easy, because a poor choice distorts the images.

## Homographies and stitching {#homographies}

A **homography** is an invertible 3 × 3 matrix $H$ that maps points between two planes, $\mathbf x' \sim H\mathbf x$. It preserves straight lines but not parallelism: lines that meet at infinity may meet at a finite point afterwards.

Normalising $h_{33} = 1$, which is possible unless $h_{33}$ is zero, shows what the entries do:

$$
H = \begin{bmatrix} h_{11} & h_{12} & h_{13} \\ h_{21} & h_{22} & h_{23} \\ h_{31} & h_{32} & 1 \end{bmatrix}.
$$

- The upper-left 2 × 2 block contains rotation, scaling and shear.
- $h_{13}$ and $h_{23}$ give the translation.
- $h_{31}$ and $h_{32}$ give the perspective distortion.

### Estimating a homography {#homography-estimation}

The vectors $\mathbf x'$ and $H\mathbf x$ have the same direction but possibly different lengths, so their cross product is zero: $\mathbf x' \times H\mathbf x = 0$. With $\mathbf x' = (x', y', 1)^\top$ and $\mathbf h_i^\top$ as row $i$ of $H$, this gives two independent equations per correspondence; the third is a combination of the others.

$$
\begin{bmatrix}
\mathbf 0^\top & -\mathbf x^\top & y'\,\mathbf x^\top \\
\mathbf x^\top & \mathbf 0^\top & -x'\,\mathbf x^\top
\end{bmatrix}
\begin{bmatrix} \mathbf h_1 \\ \mathbf h_2 \\ \mathbf h_3 \end{bmatrix} = \mathbf 0
$$

A homography has 8 degrees of freedom, so four correspondences are enough, as long as no three of the points lie on one line. With more points, the SVD gives the least-squares solution as before.

```python
def estimate_homography(src, dst):
    """Homography that maps src to dst; both are arrays of shape (n, 2), n >= 4."""
    rows = []
    for (x, y), (u, v) in zip(src, dst):
        p = np.array([x, y, 1.0])
        zero = np.zeros(3)
        rows.append(np.concatenate([zero, -p, v * p]))
        rows.append(np.concatenate([p, zero, -u * p]))
    H = solve_homogeneous(np.array(rows)).reshape(3, 3)
    return H / H[2, 2]
```

### Stitching images {#stitching}

**Stitching** combines several images into one larger image: find correspondences, estimate a homography, warp one image into the frame of the other, and blend them along a seam. A single homography describes the change between two views exactly in two cases:

- the scene is planar, for any camera movement;
- the camera only rotates about its optical centre, for any scene.

The second case is why panoramas are taken by turning the camera on the spot. If the camera also moves and the scene has depth, nearby and distant objects shift by different amounts (**parallax**), and no single homography can align both.

## Takeaways {#takeaways}

Homogeneous coordinates turn the geometry of cameras into linear algebra, and the same few lines of SVD code then solve several problems that look different at first:

| Problem | Known | Unknown | Minimum data |
| --- | --- | --- | --- |
| Calibration | 3D points and their pixels | Camera matrix $M$ | 6 points |
| Triangulation | Two camera matrices and a pixel pair | 3D point | 1 pair |
| Homography | Pixel pairs | $H$ | 4 pairs |

The algebra is the easy part. ==All of these methods depend on correct correspondences,== and that is where occlusion, missing texture and repeated structures cause trouble. Epipolar geometry helps from the other direction: it cannot say which match is right, but it rules out most of the wrong ones.
