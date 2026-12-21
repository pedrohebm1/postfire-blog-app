"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Postcard from "./card";

type Post = {
  id: number;
  bannerImage: string;
  title: string;
  createdAt: string;
  author_id: string;
  author: {
    username: string;
  };
};

export default function PostCards() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isReachedFinal, setReachedFinal] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);

  const [hasHydrated, setHasHydrated] = useState<boolean>(false);
  const isFetchingRef = useRef(false);
  const observerTargetRef = useRef<HTMLDivElement | null>(null);

  // 1. Atualização da primeira página, mantendo os posts antigos já carregados
  const refreshPosts = useCallback(async (cachedPosts: Post[]) => {
    if (isFetchingRef.current) return;

    isFetchingRef.current = true;
    setLoading(true);

    try {
      const response = await fetch("/api/posts/range/1");

      if (!response.ok) {
        throw new Error(`Erro de rede: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      const latestPosts: Post[] = data.posts;
      const latestIds = new Set(latestPosts.map((p) => p.id));
      const hasOverlap = cachedPosts.some((p) => latestIds.has(p.id));

      if (hasOverlap && data.totalPages > 1) {
        // Os posts vêm do mais novo para o mais antigo
        const oldestLatestId = latestPosts[latestPosts.length - 1].id;
        const olderPosts = cachedPosts.filter((p) => p.id < oldestLatestId);
        setPosts([...latestPosts, ...olderPosts]);
      } else {
        // Sem posts em comum haveria um buraco na lista, então recomeça
        setPosts(latestPosts);
        setCurrentPage(1);
        setReachedFinal(data.totalPages <= 1);
      }
    } catch (error) {
      console.error("Erro ao atualizar posts:", error);
    } finally {
      setLoading(false);
      isFetchingRef.current = false;
    }
  }, []);

  // 2. Hidratação e Leitura do Storage
  useEffect(() => {
    let cachedPosts: Post[] = [];

    try {
      const savedPosts = sessionStorage.getItem("posts");
      const savedPage = sessionStorage.getItem("currentPage");
      const savedIsReachedFinal = sessionStorage.getItem("isReachedFinal");

      if (savedPosts) {
        const parsedPosts = JSON.parse(savedPosts);
        if (Array.isArray(parsedPosts) && parsedPosts.length > 0) {
          cachedPosts = parsedPosts;
          setPosts(parsedPosts);
        }
      }
      
      if (savedPage) setCurrentPage(Number(savedPage));
      if (savedIsReachedFinal === "true") setReachedFinal(true);
    } catch (e) {
      console.error("Erro ao carregar do sessionStorage:", e);
      sessionStorage.clear();
    } finally {
      setHasHydrated(true);
    }

    refreshPosts(cachedPosts);
  }, [refreshPosts]);

  // 3. Gravação no Storage
  useEffect(() => {
    if (!hasHydrated) return;
    sessionStorage.setItem("posts", JSON.stringify(posts));
    sessionStorage.setItem("currentPage", currentPage.toString());
    sessionStorage.setItem("isReachedFinal", isReachedFinal.toString());
  }, [posts, currentPage, isReachedFinal, hasHydrated]);

  // 4. Função de Busca Ajustada
  const fetchPosts = useCallback(async (targetPage: number) => {
    if (isFetchingRef.current) return;

    isFetchingRef.current = true;
    setLoading(true);

    try {
      const response = await fetch(`/api/posts/range/${targetPage}`);
      
      if (!response.ok) {
        throw new Error(`Erro de rede: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();

      if (data.posts && data.posts.length > 0) {
        setPosts((prev) => {
          const existingIds = new Set(prev.map((p) => p.id));
          const newPosts = data.posts.filter((p: Post) => !existingIds.has(p.id));
          return [...prev, ...newPosts];
        });

        setCurrentPage(data.page);

        if (data.page >= data.totalPages) {
          setReachedFinal(true);
        }
      } else {
        setReachedFinal(true);
      }
    } catch (error) {
      console.error("Erro ao buscar posts:", error);
    } finally {
      setLoading(false);
      isFetchingRef.current = false;
    }
  }, []);

  // 5. Scroll Infinito
  useEffect(() => {
    if (!hasHydrated || loading || isReachedFinal) return;

    const target = observerTargetRef.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !isFetchingRef.current && !isReachedFinal) {
          const nextPage = currentPage + 1;
          fetchPosts(nextPage);
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(target);
    return () => observer.disconnect();
  }, [hasHydrated, loading, isReachedFinal, currentPage, fetchPosts]);

  if (!hasHydrated) {
    return (
      <section className="flex flex-col gap-4 justify-center m-auto min-w-4/6 lg:w-7/12 pt-10 max-w-[700px]">
        <p className="text-center py-4 text-gray-400">Carregando...</p>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-4 justify-center m-auto min-w-4/6 lg:w-7/12 pt-10 max-w-[700px]">
      {posts.map((post) => (
        <Postcard settings={{ allowBanner: true }} key={post.id} post={post} />
      ))}

      {/* Âncora invisível para o IntersectionObserver */}
      {!isReachedFinal && <div ref={observerTargetRef} className="h-10 w-full" />}

      {loading && <p className="text-center py-4 text-gray-500">Carregando mais posts...</p>}
      {isReachedFinal && posts.length > 0 && (
        <p className="text-center py-4 text-gray-400">Você chegou ao fim dos posts.</p>
      )}
    </section>
  );
}