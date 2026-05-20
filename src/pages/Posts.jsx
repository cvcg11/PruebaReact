import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router'
import Nav from '../components/Nav'
import PostForm from '../components/PostForm'
import ConfirmModal from '../components/ConfirmModal'

const Posts = () => {
  const [posts, setPosts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 5
  const navigate = useNavigate()
  const token = localStorage.getItem('fakestore_token') || sessionStorage.getItem('fakestore_token')

  const filteredPosts = posts

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / itemsPerPage))
  const startIndex = (currentPage - 1) * itemsPerPage
  const currentPosts = filteredPosts.slice(startIndex, startIndex + itemsPerPage)

  useEffect(() => {
    if (!token) {
      navigate('/')
      return
    }

    const fetchPosts = async () => {
      try {
        const response = await fetch('https://jsonplaceholder.typicode.com/posts')
        if (!response.ok) {
          throw new Error('Error al cargar los posts')
        }

        const data = await response.json()
        setPosts(data.map((post) => ({ ...post, source: 'api' })))
      } catch (err) {
        setError(err.message || 'No se pudieron cargar los posts')
      } finally {
        setLoading(false)
      }
    }

    fetchPosts()
  }, [navigate, token])

  const handlePageChange = (page) => {
    setCurrentPage(page)
  }

  const handleEditPost = async (postId) => {
    setPostError('')
    setLoadingPostDetail(true)

    const localPost = posts.find((post) => post.id === postId)
    if (localPost) {
      setEditingPost(localPost)
      setShowPostForm(true)
      setLoadingPostDetail(false)
      return
    }

    try {
      const response = await fetch(`https://jsonplaceholder.typicode.com/posts/${postId}`)
      if (!response.ok) {
        throw new Error('Error al cargar el post')
      }

      const data = await response.json()
      setEditingPost({ ...data, source: 'api' })
      setShowPostForm(true)
    } catch (err) {
      setPostError(err.message || 'No se pudo cargar el post')
    } finally {
      setLoadingPostDetail(false)
    }
  }

  const handleUpdatePost = async (formData) => {
    setPostError('')
    setPostSuccess('')
    setPostSubmitting(true)

    const isLocalPost = editingPost?.source !== 'api'

    try {
      if (isLocalPost) {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === editingPost.id ? { ...p, ...formData, source: p.source || 'local' } : p
          )
        )
        setPostSuccess('Post actualizado correctamente.')
        setShowPostForm(false)
        setEditingPost(null)
        return
      }

      const response = await fetch(`https://jsonplaceholder.typicode.com/posts/${editingPost.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })

      if (!response.ok) {
        const text = await response.text()
        throw new Error(text || 'Error actualizando post')
      }

      const data = await response.json()
      setPosts((prev) => prev.map((p) => (p.id === editingPost.id ? { ...data, source: 'api' } : p)))
      setPostSuccess('Post actualizado correctamente.')
      setShowPostForm(false)
      setEditingPost(null)
    } catch (err) {
      setPostError(err.message || 'No se pudo actualizar el post')
    } finally {
      setPostSubmitting(false)
    }
  }

  const handleDeletePost = async (postId) => {
    setPostToDelete(postId)
    setShowDeleteConfirm(true)
  }

  const confirmDeletePost = async () => {
    if (!postToDelete) return

    setPostError('')
    setPostSuccess('')
    setShowDeleteConfirm(false)

    try {
      const post = posts.find((p) => p.id === postToDelete)
      if (post?.source !== 'api') {
        setPosts((prev) => prev.filter((p) => p.id !== postToDelete))
        setPostSuccess('Post eliminado correctamente.')
        setPostToDelete(null)
        return
      }

      const response = await fetch(`https://jsonplaceholder.typicode.com/posts/${postToDelete}`, {
        method: 'DELETE'
      })

      if (!response.ok) {
        const text = await response.text()
        throw new Error(text || 'Error eliminando post')
      }

      setPosts((prev) => prev.filter((p) => p.id !== postToDelete))
      setPostSuccess('Post eliminado correctamente.')
      setPostToDelete(null)
    } catch (err) {
      setPostError(err.message || 'No se pudo eliminar el post')
      setPostToDelete(null)
    }
  }

  const cancelDeletePost = () => {
    setShowDeleteConfirm(false)
    setPostToDelete(null)
  }

  const [showPostForm, setShowPostForm] = useState(false)
  const [postSubmitting, setPostSubmitting] = useState(false)
  const [postError, setPostError] = useState('')
  const [postSuccess, setPostSuccess] = useState('')
  const [editingPost, setEditingPost] = useState(null)
  const [loadingPostDetail, setLoadingPostDetail] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [postToDelete, setPostToDelete] = useState(null)

  const handleCreatePost = async (formData) => {
    setPostError('')
    setPostSuccess('')
    setPostSubmitting(true)

    try {
      const response = await fetch('https://jsonplaceholder.typicode.com/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })

      if (!response.ok) {
        const text = await response.text()
        throw new Error(text || 'Error creando post')
      }

      const data = await response.json()
      const newPost = { ...data, source: 'local' }
      setPosts((prev) => [newPost, ...(prev || [])])
      setPostSuccess('Post creado correctamente. ID: ' + (newPost.id || '—'))
      setShowPostForm(false)
      setEditingPost(null)
      setCurrentPage(1)
    } catch (err) {
      setPostError(err.message || 'No se pudo crear el post')
    } finally {
      setPostSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-100">
      {token && <Nav />}

      <main className="container mx-auto px-4 py-8">
        <div className="mb-6 space-y-4">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-3xl font-semibold text-slate-900">Posts</h1>
            </div>
            <div className="flex items-center gap-4">
              <div className="rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200">
                <p className="text-sm text-slate-500">Total posts</p>
                <p className="mt-1 text-xl font-semibold text-slate-900">{filteredPosts.length}</p>
              </div>

              <div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingPost(null)
                    setShowPostForm((s) => !s)
                  }}
                  className="rounded-2xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500"
                >
                  Nuevo post
                </button>
              </div>
            </div>
          </div>

        </div>

        {postError && <div className="mb-4 rounded-2xl bg-rose-50 px-4 py-3 text-rose-700">{postError}</div>}
        {postSuccess && <div className="mb-4 rounded-2xl bg-emerald-50 px-4 py-3 text-emerald-700">{postSuccess}</div>}

        {showPostForm && (
          <PostForm
            initialData={editingPost || {}}
            onSubmit={editingPost ? handleUpdatePost : handleCreatePost}
            submitting={postSubmitting || loadingPostDetail}
            onClose={() => {
              setShowPostForm(false)
              setEditingPost(null)
            }}
          />
        )}

        <ConfirmModal
          title="Confirmar eliminación"
          message="¿Estás seguro de que deseas eliminar este post? Esta acción no se puede deshacer."
          isOpen={showDeleteConfirm}
          isDangerous={true}
          onConfirm={confirmDeletePost}
          onCancel={cancelDeletePost}
        />

        <div className="grid gap-6">
          <div className="rounded-3xl bg-white px-6 py-5 shadow-sm ring-1 ring-slate-200">
            <h2 className="text-lg font-medium text-slate-900">Catálogo</h2>
          </div>

          <div className="p-2">
            {loading ? (
              <div className="flex items-center justify-center py-20 text-slate-500">Cargando posts...</div>
            ) : error ? (
              <div className="rounded-2xl bg-rose-50 px-4 py-6 text-rose-700">{error}</div>
            ) : (
              <div className="grid gap-6 sm:grid-cols-2">
                {currentPosts.map((post) => (
                  <article key={post.id} className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md">
                    <div className="flex items-center justify-between gap-4">
                      <div>
                        <h3 className="text-xl font-semibold text-slate-900">{post.title}</h3>
                        <p className="mt-2 text-sm text-slate-500">Post ID {post.id}</p>
                      </div>
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium uppercase tracking-wide text-slate-600">
                        Usuario {post.userId}
                      </span>
                    </div>

                    <p className="mt-4 text-slate-700 whitespace-pre-line">{post.body}</p>

                    <div className="mt-6 flex flex-wrap gap-3">
                      <button
                        type="button"
                        onClick={() => handleEditPost(post.id)}
                        disabled={loadingPostDetail}
                        className="rounded-2xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-400"
                      >
                        Editar post
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePost(post.id)}
                        className="rounded-2xl bg-red-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-700"
                      >
                        Eliminar post
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-3 rounded-3xl bg-white px-4 py-4 shadow-sm ring-1 ring-slate-200 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-slate-600">
            Página {currentPage} de {totalPages}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              Anterior
            </button>

            {[...Array(totalPages)].map((_, index) => {
              const page = index + 1
              return (
                <button
                  key={page}
                  type="button"
                  onClick={() => handlePageChange(page)}
                  className={`rounded-2xl px-4 py-2 text-sm font-medium transition ${
                    currentPage === page
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {page}
                </button>
              )
            })}

            <button
              type="button"
              onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
              className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
            >
              Siguiente
            </button>
          </div>
        </div>
      </main>
    </div>
  )
}

export default Posts
