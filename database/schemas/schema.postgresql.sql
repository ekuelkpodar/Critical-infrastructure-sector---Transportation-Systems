--
-- PostgreSQL database dump
--


-- Dumped from database version 16.16 (Ubuntu 16.16-0ubuntu0.24.04.1)
-- Dumped by pg_dump version 16.16 (Ubuntu 16.16-0ubuntu0.24.04.1)

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: alembic_version; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.alembic_version (
    version_num character varying(32) NOT NULL
);


--
-- Name: assessment_responses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.assessment_responses (
    id integer NOT NULL,
    assessment_id integer NOT NULL,
    domain character varying(80) NOT NULL,
    question_key character varying(120) NOT NULL,
    level integer NOT NULL,
    evidence_checked boolean NOT NULL,
    note character varying(500),
    state character varying(20) DEFAULT 'scored'::character varying NOT NULL,
    CONSTRAINT ck_response_level CHECK (((level >= 0) AND (level <= 5)))
);


--
-- Name: assessment_responses_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.assessment_responses_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: assessment_responses_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.assessment_responses_id_seq OWNED BY public.assessment_responses.id;


--
-- Name: assessment_templates; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.assessment_templates (
    id integer NOT NULL,
    slug character varying(120) NOT NULL,
    name character varying(300) NOT NULL,
    category character varying(160),
    summary text,
    details json NOT NULL,
    extra json NOT NULL,
    source_refs json NOT NULL,
    related json NOT NULL,
    last_verified date,
    sector_id integer,
    status character varying(20) NOT NULL,
    classification character varying(30) NOT NULL,
    CONSTRAINT ck_assessment_templates_classification CHECK (((classification)::text = ANY ((ARRAY['public_educational'::character varying, 'public_statistical'::character varying, 'synthetic'::character varying, 'private_organizational'::character varying, 'restricted'::character varying, 'rejected'::character varying])::text[]))),
    CONSTRAINT ck_assessment_templates_status CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'validated'::character varying, 'reviewed'::character varying, 'approved'::character varying, 'published'::character varying, 'archived'::character varying])::text[])))
);


--
-- Name: assessment_templates_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.assessment_templates_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: assessment_templates_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.assessment_templates_id_seq OWNED BY public.assessment_templates.id;


--
-- Name: audit_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.audit_logs (
    id integer NOT NULL,
    at timestamp without time zone NOT NULL,
    actor_id integer,
    actor_role character varying(40),
    action character varying(80) NOT NULL,
    target character varying(300),
    detail json NOT NULL
);


--
-- Name: audit_logs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.audit_logs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: audit_logs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.audit_logs_id_seq OWNED BY public.audit_logs.id;


--
-- Name: bookmarks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.bookmarks (
    id integer NOT NULL,
    user_id integer NOT NULL,
    path character varying(400) NOT NULL,
    title character varying(300) NOT NULL,
    created_at timestamp without time zone NOT NULL
);


--
-- Name: bookmarks_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.bookmarks_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: bookmarks_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.bookmarks_id_seq OWNED BY public.bookmarks.id;


--
-- Name: dataset_versions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.dataset_versions (
    id integer NOT NULL,
    dataset_id integer NOT NULL,
    version_label character varying(80) NOT NULL,
    retrieved_at date NOT NULL,
    verified_at date,
    source_url text,
    checksum character varying(80),
    snapshot_path character varying(400),
    row_count integer,
    quality_report json NOT NULL,
    status character varying(20) NOT NULL,
    classification character varying(30) NOT NULL,
    release_vintage character varying(160),
    CONSTRAINT ck_dataset_versions_classification CHECK (((classification)::text = ANY ((ARRAY['public_educational'::character varying, 'public_statistical'::character varying, 'synthetic'::character varying, 'private_organizational'::character varying, 'restricted'::character varying, 'rejected'::character varying])::text[]))),
    CONSTRAINT ck_dataset_versions_status CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'validated'::character varying, 'reviewed'::character varying, 'approved'::character varying, 'published'::character varying, 'archived'::character varying])::text[])))
);


--
-- Name: dataset_versions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.dataset_versions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: dataset_versions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.dataset_versions_id_seq OWNED BY public.dataset_versions.id;


--
-- Name: datasets; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.datasets (
    id integer NOT NULL,
    slug character varying(120) NOT NULL,
    source_id integer NOT NULL,
    name character varying(400) NOT NULL,
    description text,
    methodology text,
    limitations text,
    coverage text,
    update_frequency character varying(200)
);


--
-- Name: datasets_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.datasets_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: datasets_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.datasets_id_seq OWNED BY public.datasets.id;


--
-- Name: metrics; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.metrics (
    id integer NOT NULL,
    slug character varying(120) NOT NULL,
    name character varying(300) NOT NULL,
    definition text NOT NULL,
    unit character varying(60) NOT NULL,
    domain character varying(20) NOT NULL,
    methodology text,
    limitations text,
    panel character varying(20),
    measure_type character varying(40),
    price_basis character varying(60),
    geographic_basis character varying(120),
    time_basis character varying(80),
    mode_definition character varying(160),
    denominator character varying(200)
);


--
-- Name: statistical_observations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.statistical_observations (
    id integer NOT NULL,
    metric_id integer NOT NULL,
    entity_type character varying(30) NOT NULL,
    entity_key character varying(80) NOT NULL,
    entity_label character varying(300),
    region_code character varying(16) NOT NULL,
    period character varying(20) NOT NULL,
    period_type character varying(12) NOT NULL,
    value double precision,
    unit character varying(60) NOT NULL,
    suppression_status character varying(30) NOT NULL,
    quality_flag character varying(60),
    coverage text,
    note text,
    verification_status character varying(20) NOT NULL,
    dataset_version_id integer NOT NULL,
    source_id integer NOT NULL,
    status character varying(20) NOT NULL,
    classification character varying(30) NOT NULL,
    CONSTRAINT ck_observation_missing_is_explained CHECK (((value IS NOT NULL) OR ((suppression_status)::text <> 'none'::text))),
    CONSTRAINT ck_statistical_observations_classification CHECK (((classification)::text = ANY ((ARRAY['public_educational'::character varying, 'public_statistical'::character varying, 'synthetic'::character varying, 'private_organizational'::character varying, 'restricted'::character varying, 'rejected'::character varying])::text[]))),
    CONSTRAINT ck_statistical_observations_status CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'validated'::character varying, 'reviewed'::character varying, 'approved'::character varying, 'published'::character varying, 'archived'::character varying])::text[])))
);


--
-- Name: economic_indicators; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.economic_indicators AS
 SELECT o.id,
    m.slug AS metric,
    o.entity_type,
    o.entity_key,
    o.entity_label,
    o.region_code,
    o.period,
    o.period_type,
    o.value,
    o.unit,
    o.suppression_status,
    o.quality_flag,
    o.verification_status,
    o.status,
    o.classification,
    o.dataset_version_id,
    o.source_id
   FROM (public.statistical_observations o
     JOIN public.metrics m ON ((m.id = o.metric_id)))
  WHERE ((m.domain)::text = 'economic'::text);


--
-- Name: freight_statistics; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.freight_statistics AS
 SELECT o.id,
    m.slug AS metric,
    o.entity_type,
    o.entity_key,
    o.entity_label,
    o.region_code,
    o.period,
    o.period_type,
    o.value,
    o.unit,
    o.suppression_status,
    o.quality_flag,
    o.verification_status,
    o.status,
    o.classification,
    o.dataset_version_id,
    o.source_id
   FROM (public.statistical_observations o
     JOIN public.metrics m ON ((m.id = o.metric_id)))
  WHERE ((m.domain)::text = 'freight'::text);


--
-- Name: geographic_regions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.geographic_regions (
    id integer NOT NULL,
    code character varying(16) NOT NULL,
    abbrev character varying(4),
    name character varying(120) NOT NULL,
    level character varying(12) NOT NULL,
    parent_code character varying(16),
    census_region character varying(20),
    CONSTRAINT ck_region_level CHECK (((level)::text = ANY ((ARRAY['nation'::character varying, 'region'::character varying, 'state'::character varying])::text[])))
);


--
-- Name: geographic_regions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.geographic_regions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: geographic_regions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.geographic_regions_id_seq OWNED BY public.geographic_regions.id;


--
-- Name: glossary_terms; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.glossary_terms (
    id integer NOT NULL,
    slug character varying(120) NOT NULL,
    name character varying(300) NOT NULL,
    category character varying(160),
    summary text,
    details json NOT NULL,
    extra json NOT NULL,
    source_refs json NOT NULL,
    related json NOT NULL,
    last_verified date,
    sector_id integer,
    status character varying(20) NOT NULL,
    classification character varying(30) NOT NULL,
    CONSTRAINT ck_glossary_terms_classification CHECK (((classification)::text = ANY ((ARRAY['public_educational'::character varying, 'public_statistical'::character varying, 'synthetic'::character varying, 'private_organizational'::character varying, 'restricted'::character varying, 'rejected'::character varying])::text[]))),
    CONSTRAINT ck_glossary_terms_status CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'validated'::character varying, 'reviewed'::character varying, 'approved'::character varying, 'published'::character varying, 'archived'::character varying])::text[])))
);


--
-- Name: glossary_terms_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.glossary_terms_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: glossary_terms_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.glossary_terms_id_seq OWNED BY public.glossary_terms.id;


--
-- Name: guidance_topics; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.guidance_topics (
    module character varying(40) NOT NULL,
    id integer NOT NULL,
    slug character varying(120) NOT NULL,
    name character varying(300) NOT NULL,
    category character varying(160),
    summary text,
    details json NOT NULL,
    extra json NOT NULL,
    source_refs json NOT NULL,
    related json NOT NULL,
    last_verified date,
    sector_id integer,
    status character varying(20) NOT NULL,
    classification character varying(30) NOT NULL,
    CONSTRAINT ck_guidance_topics_classification CHECK (((classification)::text = ANY ((ARRAY['public_educational'::character varying, 'public_statistical'::character varying, 'synthetic'::character varying, 'private_organizational'::character varying, 'restricted'::character varying, 'rejected'::character varying])::text[]))),
    CONSTRAINT ck_guidance_topics_status CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'validated'::character varying, 'reviewed'::character varying, 'approved'::character varying, 'published'::character varying, 'archived'::character varying])::text[])))
);


--
-- Name: guidance_topics_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.guidance_topics_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: guidance_topics_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.guidance_topics_id_seq OWNED BY public.guidance_topics.id;


--
-- Name: incident_lessons; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.incident_lessons (
    id integer NOT NULL,
    incident_id integer NOT NULL,
    "position" integer NOT NULL,
    lesson text NOT NULL,
    kind character varying(30) NOT NULL,
    evidence_status character varying(20) NOT NULL
);


--
-- Name: incident_lessons_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.incident_lessons_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: incident_lessons_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.incident_lessons_id_seq OWNED BY public.incident_lessons.id;


--
-- Name: incidents; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.incidents (
    date character varying(10),
    incident_category character varying(80),
    investigation_status character varying(300),
    official_url character varying(600),
    id integer NOT NULL,
    slug character varying(120) NOT NULL,
    name character varying(300) NOT NULL,
    category character varying(160),
    summary text,
    details json NOT NULL,
    extra json NOT NULL,
    source_refs json NOT NULL,
    related json NOT NULL,
    last_verified date,
    sector_id integer,
    status character varying(20) NOT NULL,
    classification character varying(30) NOT NULL,
    CONSTRAINT ck_incidents_classification CHECK (((classification)::text = ANY ((ARRAY['public_educational'::character varying, 'public_statistical'::character varying, 'synthetic'::character varying, 'private_organizational'::character varying, 'restricted'::character varying, 'rejected'::character varying])::text[]))),
    CONSTRAINT ck_incidents_status CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'validated'::character varying, 'reviewed'::character varying, 'approved'::character varying, 'published'::character varying, 'archived'::character varying])::text[])))
);


--
-- Name: incidents_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.incidents_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: incidents_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.incidents_id_seq OWNED BY public.incidents.id;


--
-- Name: industries; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.industries (
    id integer NOT NULL,
    sector_id integer,
    classification_system character varying(20) NOT NULL,
    code character varying(12) NOT NULL,
    title character varying(300) NOT NULL,
    level integer NOT NULL,
    parent_code character varying(12),
    description text,
    examples json NOT NULL,
    source_refs json NOT NULL
);


--
-- Name: industries_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.industries_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: industries_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.industries_id_seq OWNED BY public.industries.id;


--
-- Name: industry_categories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.industry_categories (
    id integer NOT NULL,
    slug character varying(120) NOT NULL,
    name character varying(300) NOT NULL,
    category character varying(160),
    summary text,
    details json NOT NULL,
    extra json NOT NULL,
    source_refs json NOT NULL,
    related json NOT NULL,
    last_verified date,
    sector_id integer,
    status character varying(20) NOT NULL,
    classification character varying(30) NOT NULL,
    CONSTRAINT ck_industry_categories_classification CHECK (((classification)::text = ANY ((ARRAY['public_educational'::character varying, 'public_statistical'::character varying, 'synthetic'::character varying, 'private_organizational'::character varying, 'restricted'::character varying, 'rejected'::character varying])::text[]))),
    CONSTRAINT ck_industry_categories_status CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'validated'::character varying, 'reviewed'::character varying, 'approved'::character varying, 'published'::character varying, 'archived'::character varying])::text[])))
);


--
-- Name: industry_categories_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.industry_categories_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: industry_categories_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.industry_categories_id_seq OWNED BY public.industry_categories.id;


--
-- Name: industry_classifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.industry_classifications (
    id integer NOT NULL,
    industry_category_id integer,
    industry_id integer,
    system character varying(20) NOT NULL,
    code character varying(20) NOT NULL,
    title character varying(300),
    note text
);


--
-- Name: industry_classifications_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.industry_classifications_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: industry_classifications_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.industry_classifications_id_seq OWNED BY public.industry_classifications.id;


--
-- Name: industry_relationships; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.industry_relationships (
    id integer NOT NULL,
    kind character varying(20) NOT NULL,
    from_key character varying(120) NOT NULL,
    from_label character varying(200) NOT NULL,
    to_key character varying(120) NOT NULL,
    to_label character varying(200) NOT NULL,
    rel_type character varying(30) NOT NULL,
    exchanged character varying(400),
    description text,
    confidence character varying(12) NOT NULL,
    evidence_status character varying(20) NOT NULL,
    source_refs json NOT NULL,
    details json NOT NULL,
    status character varying(20) NOT NULL,
    classification character varying(30) NOT NULL,
    CONSTRAINT ck_industry_relationships_classification CHECK (((classification)::text = ANY ((ARRAY['public_educational'::character varying, 'public_statistical'::character varying, 'synthetic'::character varying, 'private_organizational'::character varying, 'restricted'::character varying, 'rejected'::character varying])::text[]))),
    CONSTRAINT ck_industry_relationships_status CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'validated'::character varying, 'reviewed'::character varying, 'approved'::character varying, 'published'::character varying, 'archived'::character varying])::text[])))
);


--
-- Name: industry_relationships_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.industry_relationships_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: industry_relationships_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.industry_relationships_id_seq OWNED BY public.industry_relationships.id;


--
-- Name: infrastructure_statistics; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.infrastructure_statistics AS
 SELECT o.id,
    m.slug AS metric,
    o.entity_type,
    o.entity_key,
    o.entity_label,
    o.region_code,
    o.period,
    o.period_type,
    o.value,
    o.unit,
    o.suppression_status,
    o.quality_flag,
    o.verification_status,
    o.status,
    o.classification,
    o.dataset_version_id,
    o.source_id
   FROM (public.statistical_observations o
     JOIN public.metrics m ON ((m.id = o.metric_id)))
  WHERE ((m.domain)::text = 'infrastructure'::text);


--
-- Name: ingestion_jobs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ingestion_jobs (
    id integer NOT NULL,
    adapter character varying(80) NOT NULL,
    dataset_slug character varying(120),
    status character varying(20) NOT NULL,
    started_at timestamp without time zone NOT NULL,
    finished_at timestamp without time zone,
    rows_read integer NOT NULL,
    rows_loaded integer NOT NULL,
    rows_rejected integer NOT NULL,
    message text,
    quality_report json NOT NULL
);


--
-- Name: ingestion_jobs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.ingestion_jobs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: ingestion_jobs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.ingestion_jobs_id_seq OWNED BY public.ingestion_jobs.id;


--
-- Name: knowledge_graph_edges; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.knowledge_graph_edges (
    id integer NOT NULL,
    source_key character varying(200) NOT NULL,
    target_key character varying(200) NOT NULL,
    rel_type character varying(30) NOT NULL,
    source_slug character varying(120),
    citation_url character varying(600),
    evidence text,
    confidence character varying(12) NOT NULL,
    valid_from date,
    valid_to date,
    publication_date date,
    review_date date,
    verification_status character varying(20) NOT NULL,
    status character varying(20) NOT NULL,
    classification character varying(30) NOT NULL,
    CONSTRAINT ck_knowledge_graph_edges_classification CHECK (((classification)::text = ANY ((ARRAY['public_educational'::character varying, 'public_statistical'::character varying, 'synthetic'::character varying, 'private_organizational'::character varying, 'restricted'::character varying, 'rejected'::character varying])::text[]))),
    CONSTRAINT ck_knowledge_graph_edges_status CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'validated'::character varying, 'reviewed'::character varying, 'approved'::character varying, 'published'::character varying, 'archived'::character varying])::text[])))
);


--
-- Name: knowledge_graph_edges_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.knowledge_graph_edges_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: knowledge_graph_edges_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.knowledge_graph_edges_id_seq OWNED BY public.knowledge_graph_edges.id;


--
-- Name: knowledge_graph_nodes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.knowledge_graph_nodes (
    id integer NOT NULL,
    key character varying(200) NOT NULL,
    type character varying(40) NOT NULL,
    label character varying(300) NOT NULL,
    summary text,
    route character varying(300),
    sector_id integer,
    status character varying(20) NOT NULL,
    classification character varying(30) NOT NULL,
    CONSTRAINT ck_knowledge_graph_nodes_classification CHECK (((classification)::text = ANY ((ARRAY['public_educational'::character varying, 'public_statistical'::character varying, 'synthetic'::character varying, 'private_organizational'::character varying, 'restricted'::character varying, 'rejected'::character varying])::text[]))),
    CONSTRAINT ck_knowledge_graph_nodes_status CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'validated'::character varying, 'reviewed'::character varying, 'approved'::character varying, 'published'::character varying, 'archived'::character varying])::text[])))
);


--
-- Name: knowledge_graph_nodes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.knowledge_graph_nodes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: knowledge_graph_nodes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.knowledge_graph_nodes_id_seq OWNED BY public.knowledge_graph_nodes.id;


--
-- Name: learning_courses; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.learning_courses (
    level character varying(20) NOT NULL,
    id integer NOT NULL,
    slug character varying(120) NOT NULL,
    name character varying(300) NOT NULL,
    category character varying(160),
    summary text,
    details json NOT NULL,
    extra json NOT NULL,
    source_refs json NOT NULL,
    related json NOT NULL,
    last_verified date,
    sector_id integer,
    status character varying(20) NOT NULL,
    classification character varying(30) NOT NULL,
    CONSTRAINT ck_learning_courses_classification CHECK (((classification)::text = ANY ((ARRAY['public_educational'::character varying, 'public_statistical'::character varying, 'synthetic'::character varying, 'private_organizational'::character varying, 'restricted'::character varying, 'rejected'::character varying])::text[]))),
    CONSTRAINT ck_learning_courses_status CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'validated'::character varying, 'reviewed'::character varying, 'approved'::character varying, 'published'::character varying, 'archived'::character varying])::text[])))
);


--
-- Name: learning_courses_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.learning_courses_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: learning_courses_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.learning_courses_id_seq OWNED BY public.learning_courses.id;


--
-- Name: learning_modules; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.learning_modules (
    id integer NOT NULL,
    course_id integer NOT NULL,
    "position" integer NOT NULL,
    slug character varying(120) NOT NULL,
    title character varying(300) NOT NULL,
    body json NOT NULL,
    key_terms json NOT NULL,
    see_also json NOT NULL
);


--
-- Name: learning_modules_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.learning_modules_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: learning_modules_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.learning_modules_id_seq OWNED BY public.learning_modules.id;


--
-- Name: materials; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.materials (
    id integer NOT NULL,
    slug character varying(120) NOT NULL,
    name character varying(300) NOT NULL,
    category character varying(160),
    summary text,
    details json NOT NULL,
    extra json NOT NULL,
    source_refs json NOT NULL,
    related json NOT NULL,
    last_verified date,
    sector_id integer,
    status character varying(20) NOT NULL,
    classification character varying(30) NOT NULL,
    CONSTRAINT ck_materials_classification CHECK (((classification)::text = ANY ((ARRAY['public_educational'::character varying, 'public_statistical'::character varying, 'synthetic'::character varying, 'private_organizational'::character varying, 'restricted'::character varying, 'rejected'::character varying])::text[]))),
    CONSTRAINT ck_materials_status CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'validated'::character varying, 'reviewed'::character varying, 'approved'::character varying, 'published'::character varying, 'archived'::character varying])::text[])))
);


--
-- Name: materials_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.materials_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: materials_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.materials_id_seq OWNED BY public.materials.id;


--
-- Name: metrics_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.metrics_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: metrics_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.metrics_id_seq OWNED BY public.metrics.id;


--
-- Name: organizations; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.organizations (
    website character varying(300),
    hq_country character varying(80),
    org_type character varying(120),
    parent_slug character varying(120),
    id integer NOT NULL,
    slug character varying(120) NOT NULL,
    name character varying(300) NOT NULL,
    category character varying(160),
    summary text,
    details json NOT NULL,
    extra json NOT NULL,
    source_refs json NOT NULL,
    related json NOT NULL,
    last_verified date,
    sector_id integer,
    status character varying(20) NOT NULL,
    classification character varying(30) NOT NULL,
    CONSTRAINT ck_organizations_classification CHECK (((classification)::text = ANY ((ARRAY['public_educational'::character varying, 'public_statistical'::character varying, 'synthetic'::character varying, 'private_organizational'::character varying, 'restricted'::character varying, 'rejected'::character varying])::text[]))),
    CONSTRAINT ck_organizations_status CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'validated'::character varying, 'reviewed'::character varying, 'approved'::character varying, 'published'::character varying, 'archived'::character varying])::text[])))
);


--
-- Name: organizations_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.organizations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: organizations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.organizations_id_seq OWNED BY public.organizations.id;


--
-- Name: passenger_statistics; Type: VIEW; Schema: public; Owner: -
--

CREATE VIEW public.passenger_statistics AS
 SELECT o.id,
    m.slug AS metric,
    o.entity_type,
    o.entity_key,
    o.entity_label,
    o.region_code,
    o.period,
    o.period_type,
    o.value,
    o.unit,
    o.suppression_status,
    o.quality_flag,
    o.verification_status,
    o.status,
    o.classification,
    o.dataset_version_id,
    o.source_id
   FROM (public.statistical_observations o
     JOIN public.metrics m ON ((m.id = o.metric_id)))
  WHERE ((m.domain)::text = 'passenger'::text);


--
-- Name: private_assessments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.private_assessments (
    id integer NOT NULL,
    user_id integer NOT NULL,
    template_slug character varying(120) NOT NULL,
    title character varying(200) NOT NULL,
    classification character varying(30) NOT NULL,
    created_at timestamp without time zone NOT NULL,
    updated_at timestamp without time zone NOT NULL,
    CONSTRAINT ck_assessment_always_private CHECK (((classification)::text = 'private_organizational'::text))
);


--
-- Name: private_assessments_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.private_assessments_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: private_assessments_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.private_assessments_id_seq OWNED BY public.private_assessments.id;


--
-- Name: quizzes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.quizzes (
    id integer NOT NULL,
    course_id integer NOT NULL,
    "position" integer NOT NULL,
    question text NOT NULL,
    options json NOT NULL,
    answer_index integer NOT NULL,
    explanation text
);


--
-- Name: quizzes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.quizzes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: quizzes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.quizzes_id_seq OWNED BY public.quizzes.id;


--
-- Name: record_revisions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.record_revisions (
    id integer NOT NULL,
    record_key character varying(200) NOT NULL,
    revision integer NOT NULL,
    action character varying(20) NOT NULL,
    status character varying(20) NOT NULL,
    changes json NOT NULL,
    reason text NOT NULL,
    actor_id integer,
    actor_role character varying(40),
    at timestamp without time zone NOT NULL
);


--
-- Name: record_revisions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.record_revisions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: record_revisions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.record_revisions_id_seq OWNED BY public.record_revisions.id;


--
-- Name: regulatory_documents; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.regulatory_documents (
    issuing_authority character varying(300),
    jurisdiction character varying(120),
    doc_type character varying(30),
    publication_date character varying(10),
    revision_date character varying(10),
    effective_date character varying(10),
    legal_status text,
    official_url character varying(600),
    id integer NOT NULL,
    slug character varying(120) NOT NULL,
    name character varying(300) NOT NULL,
    category character varying(160),
    summary text,
    details json NOT NULL,
    extra json NOT NULL,
    source_refs json NOT NULL,
    related json NOT NULL,
    last_verified date,
    sector_id integer,
    status character varying(20) NOT NULL,
    classification character varying(30) NOT NULL,
    CONSTRAINT ck_regulatory_documents_classification CHECK (((classification)::text = ANY ((ARRAY['public_educational'::character varying, 'public_statistical'::character varying, 'synthetic'::character varying, 'private_organizational'::character varying, 'restricted'::character varying, 'rejected'::character varying])::text[]))),
    CONSTRAINT ck_regulatory_documents_status CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'validated'::character varying, 'reviewed'::character varying, 'approved'::character varying, 'published'::character varying, 'archived'::character varying])::text[])))
);


--
-- Name: regulatory_documents_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.regulatory_documents_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: regulatory_documents_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.regulatory_documents_id_seq OWNED BY public.regulatory_documents.id;


--
-- Name: regulatory_versions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.regulatory_versions (
    id integer NOT NULL,
    document_id integer NOT NULL,
    "position" integer NOT NULL,
    label character varying(300) NOT NULL,
    date character varying(10),
    change_summary text
);


--
-- Name: regulatory_versions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.regulatory_versions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: regulatory_versions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.regulatory_versions_id_seq OWNED BY public.regulatory_versions.id;


--
-- Name: reports; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.reports (
    id integer NOT NULL,
    user_id integer,
    title character varying(300) NOT NULL,
    kind character varying(40) NOT NULL,
    payload json NOT NULL,
    classification character varying(30) NOT NULL,
    created_at timestamp without time zone NOT NULL
);


--
-- Name: reports_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.reports_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: reports_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.reports_id_seq OWNED BY public.reports.id;


--
-- Name: research_publications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.research_publications (
    id integer NOT NULL,
    openalex_id character varying(40) NOT NULL,
    doi character varying(200),
    title text NOT NULL,
    year integer,
    venue character varying(400),
    authors json NOT NULL,
    cited_by_count integer,
    topics json NOT NULL,
    is_open_access boolean,
    url character varying(600),
    query character varying(300),
    theme character varying(80),
    retrieved_at date,
    status character varying(20) NOT NULL,
    classification character varying(30) NOT NULL,
    publication_type character varying(40),
    is_retracted boolean,
    CONSTRAINT ck_research_publications_classification CHECK (((classification)::text = ANY ((ARRAY['public_educational'::character varying, 'public_statistical'::character varying, 'synthetic'::character varying, 'private_organizational'::character varying, 'restricted'::character varying, 'rejected'::character varying])::text[]))),
    CONSTRAINT ck_research_publications_status CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'validated'::character varying, 'reviewed'::character varying, 'approved'::character varying, 'published'::character varying, 'archived'::character varying])::text[])))
);


--
-- Name: research_publications_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.research_publications_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: research_publications_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.research_publications_id_seq OWNED BY public.research_publications.id;


--
-- Name: review_queue; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.review_queue (
    id integer NOT NULL,
    item_type character varying(40) NOT NULL,
    item_ref character varying(200) NOT NULL,
    title character varying(400) NOT NULL,
    state character varying(20) NOT NULL,
    submitted_at timestamp without time zone NOT NULL,
    decided_at timestamp without time zone,
    decided_by integer,
    notes text
);


--
-- Name: review_queue_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.review_queue_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: review_queue_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.review_queue_id_seq OWNED BY public.review_queue.id;


--
-- Name: safety_controls; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.safety_controls (
    id integer NOT NULL,
    slug character varying(120) NOT NULL,
    name character varying(300) NOT NULL,
    category character varying(160),
    summary text,
    details json NOT NULL,
    extra json NOT NULL,
    source_refs json NOT NULL,
    related json NOT NULL,
    last_verified date,
    sector_id integer,
    status character varying(20) NOT NULL,
    classification character varying(30) NOT NULL,
    CONSTRAINT ck_safety_controls_classification CHECK (((classification)::text = ANY ((ARRAY['public_educational'::character varying, 'public_statistical'::character varying, 'synthetic'::character varying, 'private_organizational'::character varying, 'restricted'::character varying, 'rejected'::character varying])::text[]))),
    CONSTRAINT ck_safety_controls_status CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'validated'::character varying, 'reviewed'::character varying, 'approved'::character varying, 'published'::character varying, 'archived'::character varying])::text[])))
);


--
-- Name: safety_controls_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.safety_controls_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: safety_controls_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.safety_controls_id_seq OWNED BY public.safety_controls.id;


--
-- Name: saved_views; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.saved_views (
    id integer NOT NULL,
    token character varying(40) NOT NULL,
    user_id integer,
    title character varying(200) NOT NULL,
    description text,
    items json NOT NULL,
    classification character varying(30) NOT NULL,
    created_at timestamp without time zone NOT NULL
);


--
-- Name: saved_views_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.saved_views_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: saved_views_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.saved_views_id_seq OWNED BY public.saved_views.id;


--
-- Name: sectors; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sectors (
    id integer NOT NULL,
    slug character varying(80) NOT NULL,
    number integer,
    name character varying(200) NOT NULL,
    description text,
    srma character varying(300),
    is_primary boolean NOT NULL,
    source_refs json NOT NULL
);


--
-- Name: sectors_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.sectors_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: sectors_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.sectors_id_seq OWNED BY public.sectors.id;


--
-- Name: security_controls; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.security_controls (
    id integer NOT NULL,
    slug character varying(120) NOT NULL,
    name character varying(300) NOT NULL,
    category character varying(160),
    summary text,
    details json NOT NULL,
    extra json NOT NULL,
    source_refs json NOT NULL,
    related json NOT NULL,
    last_verified date,
    sector_id integer,
    status character varying(20) NOT NULL,
    classification character varying(30) NOT NULL,
    CONSTRAINT ck_security_controls_classification CHECK (((classification)::text = ANY ((ARRAY['public_educational'::character varying, 'public_statistical'::character varying, 'synthetic'::character varying, 'private_organizational'::character varying, 'restricted'::character varying, 'rejected'::character varying])::text[]))),
    CONSTRAINT ck_security_controls_status CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'validated'::character varying, 'reviewed'::character varying, 'approved'::character varying, 'published'::character varying, 'archived'::character varying])::text[])))
);


--
-- Name: security_controls_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.security_controls_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: security_controls_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.security_controls_id_seq OWNED BY public.security_controls.id;


--
-- Name: simulation_models; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.simulation_models (
    id integer NOT NULL,
    slug character varying(120) NOT NULL,
    name character varying(300) NOT NULL,
    category character varying(160),
    summary text,
    details json NOT NULL,
    extra json NOT NULL,
    source_refs json NOT NULL,
    related json NOT NULL,
    last_verified date,
    sector_id integer,
    status character varying(20) NOT NULL,
    classification character varying(30) NOT NULL,
    CONSTRAINT ck_simulation_models_classification CHECK (((classification)::text = ANY ((ARRAY['public_educational'::character varying, 'public_statistical'::character varying, 'synthetic'::character varying, 'private_organizational'::character varying, 'restricted'::character varying, 'rejected'::character varying])::text[]))),
    CONSTRAINT ck_simulation_models_status CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'validated'::character varying, 'reviewed'::character varying, 'approved'::character varying, 'published'::character varying, 'archived'::character varying])::text[])))
);


--
-- Name: simulation_models_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.simulation_models_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: simulation_models_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.simulation_models_id_seq OWNED BY public.simulation_models.id;


--
-- Name: simulation_runs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.simulation_runs (
    id integer NOT NULL,
    model_slug character varying(120) NOT NULL,
    params json NOT NULL,
    seed integer NOT NULL,
    summary json NOT NULL,
    classification character varying(30) NOT NULL,
    created_at timestamp without time zone NOT NULL
);


--
-- Name: simulation_runs_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.simulation_runs_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: simulation_runs_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.simulation_runs_id_seq OWNED BY public.simulation_runs.id;


--
-- Name: sources; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.sources (
    id integer NOT NULL,
    slug character varying(120) NOT NULL,
    name character varying(400) NOT NULL,
    publisher character varying(300),
    url character varying(600),
    license character varying(300),
    access_method character varying(40),
    notes text
);


--
-- Name: sources_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.sources_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: sources_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.sources_id_seq OWNED BY public.sources.id;


--
-- Name: statistical_observations_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.statistical_observations_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: statistical_observations_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.statistical_observations_id_seq OWNED BY public.statistical_observations.id;


--
-- Name: technologies; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.technologies (
    id integer NOT NULL,
    slug character varying(120) NOT NULL,
    name character varying(300) NOT NULL,
    category character varying(160),
    summary text,
    details json NOT NULL,
    extra json NOT NULL,
    source_refs json NOT NULL,
    related json NOT NULL,
    last_verified date,
    sector_id integer,
    status character varying(20) NOT NULL,
    classification character varying(30) NOT NULL,
    CONSTRAINT ck_technologies_classification CHECK (((classification)::text = ANY ((ARRAY['public_educational'::character varying, 'public_statistical'::character varying, 'synthetic'::character varying, 'private_organizational'::character varying, 'restricted'::character varying, 'rejected'::character varying])::text[]))),
    CONSTRAINT ck_technologies_status CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'validated'::character varying, 'reviewed'::character varying, 'approved'::character varying, 'published'::character varying, 'archived'::character varying])::text[])))
);


--
-- Name: technologies_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.technologies_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: technologies_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.technologies_id_seq OWNED BY public.technologies.id;


--
-- Name: threat_categories; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.threat_categories (
    id integer NOT NULL,
    slug character varying(120) NOT NULL,
    name character varying(300) NOT NULL,
    category character varying(160),
    summary text,
    details json NOT NULL,
    extra json NOT NULL,
    source_refs json NOT NULL,
    related json NOT NULL,
    last_verified date,
    sector_id integer,
    status character varying(20) NOT NULL,
    classification character varying(30) NOT NULL,
    CONSTRAINT ck_threat_categories_classification CHECK (((classification)::text = ANY ((ARRAY['public_educational'::character varying, 'public_statistical'::character varying, 'synthetic'::character varying, 'private_organizational'::character varying, 'restricted'::character varying, 'rejected'::character varying])::text[]))),
    CONSTRAINT ck_threat_categories_status CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'validated'::character varying, 'reviewed'::character varying, 'approved'::character varying, 'published'::character varying, 'archived'::character varying])::text[])))
);


--
-- Name: threat_categories_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.threat_categories_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: threat_categories_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.threat_categories_id_seq OWNED BY public.threat_categories.id;


--
-- Name: transport_archetypes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.transport_archetypes (
    id integer NOT NULL,
    kind character varying(20) NOT NULL,
    modes json NOT NULL,
    slug character varying(120) NOT NULL,
    name character varying(300) NOT NULL,
    category character varying(160),
    summary text,
    details json NOT NULL,
    extra json NOT NULL,
    source_refs json NOT NULL,
    related json NOT NULL,
    last_verified date,
    sector_id integer,
    status character varying(20) NOT NULL,
    classification character varying(30) NOT NULL,
    CONSTRAINT ck_transport_archetypes_classification CHECK (((classification)::text = ANY ((ARRAY['public_educational'::character varying, 'public_statistical'::character varying, 'synthetic'::character varying, 'private_organizational'::character varying, 'restricted'::character varying, 'rejected'::character varying])::text[]))),
    CONSTRAINT ck_transport_archetypes_status CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'validated'::character varying, 'reviewed'::character varying, 'approved'::character varying, 'published'::character varying, 'archived'::character varying])::text[])))
);


--
-- Name: transport_archetypes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.transport_archetypes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: transport_archetypes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.transport_archetypes_id_seq OWNED BY public.transport_archetypes.id;


--
-- Name: transport_concepts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.transport_concepts (
    id integer NOT NULL,
    slug character varying(120) NOT NULL,
    name character varying(300) NOT NULL,
    category character varying(160),
    summary text,
    details json NOT NULL,
    extra json NOT NULL,
    source_refs json NOT NULL,
    related json NOT NULL,
    last_verified date,
    sector_id integer,
    status character varying(20) NOT NULL,
    classification character varying(30) NOT NULL,
    CONSTRAINT ck_transport_concepts_classification CHECK (((classification)::text = ANY ((ARRAY['public_educational'::character varying, 'public_statistical'::character varying, 'synthetic'::character varying, 'private_organizational'::character varying, 'restricted'::character varying, 'rejected'::character varying])::text[]))),
    CONSTRAINT ck_transport_concepts_status CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'validated'::character varying, 'reviewed'::character varying, 'approved'::character varying, 'published'::character varying, 'archived'::character varying])::text[])))
);


--
-- Name: transport_concepts_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.transport_concepts_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: transport_concepts_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.transport_concepts_id_seq OWNED BY public.transport_concepts.id;


--
-- Name: transport_modes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.transport_modes (
    id integer NOT NULL,
    "position" integer NOT NULL,
    slug character varying(120) NOT NULL,
    name character varying(300) NOT NULL,
    category character varying(160),
    summary text,
    details json NOT NULL,
    extra json NOT NULL,
    source_refs json NOT NULL,
    related json NOT NULL,
    last_verified date,
    sector_id integer,
    status character varying(20) NOT NULL,
    classification character varying(30) NOT NULL,
    CONSTRAINT ck_transport_modes_classification CHECK (((classification)::text = ANY ((ARRAY['public_educational'::character varying, 'public_statistical'::character varying, 'synthetic'::character varying, 'private_organizational'::character varying, 'restricted'::character varying, 'rejected'::character varying])::text[]))),
    CONSTRAINT ck_transport_modes_status CHECK (((status)::text = ANY ((ARRAY['draft'::character varying, 'validated'::character varying, 'reviewed'::character varying, 'approved'::character varying, 'published'::character varying, 'archived'::character varying])::text[])))
);


--
-- Name: transport_modes_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.transport_modes_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: transport_modes_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.transport_modes_id_seq OWNED BY public.transport_modes.id;


--
-- Name: user_profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_profiles (
    id integer NOT NULL,
    email character varying(320) NOT NULL,
    display_name character varying(120),
    password_hash character varying(300) NOT NULL,
    role character varying(40) NOT NULL,
    is_active boolean NOT NULL,
    created_at timestamp without time zone NOT NULL
);


--
-- Name: user_profiles_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.user_profiles_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: user_profiles_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.user_profiles_id_seq OWNED BY public.user_profiles.id;


--
-- Name: user_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_sessions (
    id integer NOT NULL,
    token_hash character varying(64) NOT NULL,
    csrf_token character varying(64) NOT NULL,
    user_id integer NOT NULL,
    created_at timestamp without time zone NOT NULL,
    expires_at timestamp without time zone NOT NULL
);


--
-- Name: user_sessions_id_seq; Type: SEQUENCE; Schema: public; Owner: -
--

CREATE SEQUENCE public.user_sessions_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;


--
-- Name: user_sessions_id_seq; Type: SEQUENCE OWNED BY; Schema: public; Owner: -
--

ALTER SEQUENCE public.user_sessions_id_seq OWNED BY public.user_sessions.id;


--
-- Name: assessment_responses id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assessment_responses ALTER COLUMN id SET DEFAULT nextval('public.assessment_responses_id_seq'::regclass);


--
-- Name: assessment_templates id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assessment_templates ALTER COLUMN id SET DEFAULT nextval('public.assessment_templates_id_seq'::regclass);


--
-- Name: audit_logs id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs ALTER COLUMN id SET DEFAULT nextval('public.audit_logs_id_seq'::regclass);


--
-- Name: bookmarks id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bookmarks ALTER COLUMN id SET DEFAULT nextval('public.bookmarks_id_seq'::regclass);


--
-- Name: dataset_versions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dataset_versions ALTER COLUMN id SET DEFAULT nextval('public.dataset_versions_id_seq'::regclass);


--
-- Name: datasets id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.datasets ALTER COLUMN id SET DEFAULT nextval('public.datasets_id_seq'::regclass);


--
-- Name: geographic_regions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.geographic_regions ALTER COLUMN id SET DEFAULT nextval('public.geographic_regions_id_seq'::regclass);


--
-- Name: glossary_terms id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.glossary_terms ALTER COLUMN id SET DEFAULT nextval('public.glossary_terms_id_seq'::regclass);


--
-- Name: guidance_topics id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.guidance_topics ALTER COLUMN id SET DEFAULT nextval('public.guidance_topics_id_seq'::regclass);


--
-- Name: incident_lessons id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incident_lessons ALTER COLUMN id SET DEFAULT nextval('public.incident_lessons_id_seq'::regclass);


--
-- Name: incidents id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incidents ALTER COLUMN id SET DEFAULT nextval('public.incidents_id_seq'::regclass);


--
-- Name: industries id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.industries ALTER COLUMN id SET DEFAULT nextval('public.industries_id_seq'::regclass);


--
-- Name: industry_categories id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.industry_categories ALTER COLUMN id SET DEFAULT nextval('public.industry_categories_id_seq'::regclass);


--
-- Name: industry_classifications id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.industry_classifications ALTER COLUMN id SET DEFAULT nextval('public.industry_classifications_id_seq'::regclass);


--
-- Name: industry_relationships id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.industry_relationships ALTER COLUMN id SET DEFAULT nextval('public.industry_relationships_id_seq'::regclass);


--
-- Name: ingestion_jobs id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ingestion_jobs ALTER COLUMN id SET DEFAULT nextval('public.ingestion_jobs_id_seq'::regclass);


--
-- Name: knowledge_graph_edges id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_graph_edges ALTER COLUMN id SET DEFAULT nextval('public.knowledge_graph_edges_id_seq'::regclass);


--
-- Name: knowledge_graph_nodes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_graph_nodes ALTER COLUMN id SET DEFAULT nextval('public.knowledge_graph_nodes_id_seq'::regclass);


--
-- Name: learning_courses id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.learning_courses ALTER COLUMN id SET DEFAULT nextval('public.learning_courses_id_seq'::regclass);


--
-- Name: learning_modules id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.learning_modules ALTER COLUMN id SET DEFAULT nextval('public.learning_modules_id_seq'::regclass);


--
-- Name: materials id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.materials ALTER COLUMN id SET DEFAULT nextval('public.materials_id_seq'::regclass);


--
-- Name: metrics id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.metrics ALTER COLUMN id SET DEFAULT nextval('public.metrics_id_seq'::regclass);


--
-- Name: organizations id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organizations ALTER COLUMN id SET DEFAULT nextval('public.organizations_id_seq'::regclass);


--
-- Name: private_assessments id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.private_assessments ALTER COLUMN id SET DEFAULT nextval('public.private_assessments_id_seq'::regclass);


--
-- Name: quizzes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quizzes ALTER COLUMN id SET DEFAULT nextval('public.quizzes_id_seq'::regclass);


--
-- Name: record_revisions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.record_revisions ALTER COLUMN id SET DEFAULT nextval('public.record_revisions_id_seq'::regclass);


--
-- Name: regulatory_documents id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.regulatory_documents ALTER COLUMN id SET DEFAULT nextval('public.regulatory_documents_id_seq'::regclass);


--
-- Name: regulatory_versions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.regulatory_versions ALTER COLUMN id SET DEFAULT nextval('public.regulatory_versions_id_seq'::regclass);


--
-- Name: reports id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reports ALTER COLUMN id SET DEFAULT nextval('public.reports_id_seq'::regclass);


--
-- Name: research_publications id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.research_publications ALTER COLUMN id SET DEFAULT nextval('public.research_publications_id_seq'::regclass);


--
-- Name: review_queue id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.review_queue ALTER COLUMN id SET DEFAULT nextval('public.review_queue_id_seq'::regclass);


--
-- Name: safety_controls id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.safety_controls ALTER COLUMN id SET DEFAULT nextval('public.safety_controls_id_seq'::regclass);


--
-- Name: saved_views id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saved_views ALTER COLUMN id SET DEFAULT nextval('public.saved_views_id_seq'::regclass);


--
-- Name: sectors id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sectors ALTER COLUMN id SET DEFAULT nextval('public.sectors_id_seq'::regclass);


--
-- Name: security_controls id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.security_controls ALTER COLUMN id SET DEFAULT nextval('public.security_controls_id_seq'::regclass);


--
-- Name: simulation_models id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.simulation_models ALTER COLUMN id SET DEFAULT nextval('public.simulation_models_id_seq'::regclass);


--
-- Name: simulation_runs id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.simulation_runs ALTER COLUMN id SET DEFAULT nextval('public.simulation_runs_id_seq'::regclass);


--
-- Name: sources id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sources ALTER COLUMN id SET DEFAULT nextval('public.sources_id_seq'::regclass);


--
-- Name: statistical_observations id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.statistical_observations ALTER COLUMN id SET DEFAULT nextval('public.statistical_observations_id_seq'::regclass);


--
-- Name: technologies id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.technologies ALTER COLUMN id SET DEFAULT nextval('public.technologies_id_seq'::regclass);


--
-- Name: threat_categories id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.threat_categories ALTER COLUMN id SET DEFAULT nextval('public.threat_categories_id_seq'::regclass);


--
-- Name: transport_archetypes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.transport_archetypes ALTER COLUMN id SET DEFAULT nextval('public.transport_archetypes_id_seq'::regclass);


--
-- Name: transport_concepts id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.transport_concepts ALTER COLUMN id SET DEFAULT nextval('public.transport_concepts_id_seq'::regclass);


--
-- Name: transport_modes id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.transport_modes ALTER COLUMN id SET DEFAULT nextval('public.transport_modes_id_seq'::regclass);


--
-- Name: user_profiles id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_profiles ALTER COLUMN id SET DEFAULT nextval('public.user_profiles_id_seq'::regclass);


--
-- Name: user_sessions id; Type: DEFAULT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_sessions ALTER COLUMN id SET DEFAULT nextval('public.user_sessions_id_seq'::regclass);


--
-- Name: alembic_version alembic_version_pkc; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.alembic_version
    ADD CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num);


--
-- Name: assessment_responses assessment_responses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assessment_responses
    ADD CONSTRAINT assessment_responses_pkey PRIMARY KEY (id);


--
-- Name: assessment_templates assessment_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assessment_templates
    ADD CONSTRAINT assessment_templates_pkey PRIMARY KEY (id);


--
-- Name: audit_logs audit_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.audit_logs
    ADD CONSTRAINT audit_logs_pkey PRIMARY KEY (id);


--
-- Name: bookmarks bookmarks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bookmarks
    ADD CONSTRAINT bookmarks_pkey PRIMARY KEY (id);


--
-- Name: dataset_versions dataset_versions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dataset_versions
    ADD CONSTRAINT dataset_versions_pkey PRIMARY KEY (id);


--
-- Name: datasets datasets_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.datasets
    ADD CONSTRAINT datasets_pkey PRIMARY KEY (id);


--
-- Name: datasets datasets_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.datasets
    ADD CONSTRAINT datasets_slug_key UNIQUE (slug);


--
-- Name: geographic_regions geographic_regions_code_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.geographic_regions
    ADD CONSTRAINT geographic_regions_code_key UNIQUE (code);


--
-- Name: geographic_regions geographic_regions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.geographic_regions
    ADD CONSTRAINT geographic_regions_pkey PRIMARY KEY (id);


--
-- Name: glossary_terms glossary_terms_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.glossary_terms
    ADD CONSTRAINT glossary_terms_pkey PRIMARY KEY (id);


--
-- Name: guidance_topics guidance_topics_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.guidance_topics
    ADD CONSTRAINT guidance_topics_pkey PRIMARY KEY (id);


--
-- Name: incident_lessons incident_lessons_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incident_lessons
    ADD CONSTRAINT incident_lessons_pkey PRIMARY KEY (id);


--
-- Name: incidents incidents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incidents
    ADD CONSTRAINT incidents_pkey PRIMARY KEY (id);


--
-- Name: industries industries_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.industries
    ADD CONSTRAINT industries_pkey PRIMARY KEY (id);


--
-- Name: industry_categories industry_categories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.industry_categories
    ADD CONSTRAINT industry_categories_pkey PRIMARY KEY (id);


--
-- Name: industry_classifications industry_classifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.industry_classifications
    ADD CONSTRAINT industry_classifications_pkey PRIMARY KEY (id);


--
-- Name: industry_relationships industry_relationships_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.industry_relationships
    ADD CONSTRAINT industry_relationships_pkey PRIMARY KEY (id);


--
-- Name: ingestion_jobs ingestion_jobs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ingestion_jobs
    ADD CONSTRAINT ingestion_jobs_pkey PRIMARY KEY (id);


--
-- Name: knowledge_graph_edges knowledge_graph_edges_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_graph_edges
    ADD CONSTRAINT knowledge_graph_edges_pkey PRIMARY KEY (id);


--
-- Name: knowledge_graph_nodes knowledge_graph_nodes_key_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_graph_nodes
    ADD CONSTRAINT knowledge_graph_nodes_key_key UNIQUE (key);


--
-- Name: knowledge_graph_nodes knowledge_graph_nodes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_graph_nodes
    ADD CONSTRAINT knowledge_graph_nodes_pkey PRIMARY KEY (id);


--
-- Name: learning_courses learning_courses_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.learning_courses
    ADD CONSTRAINT learning_courses_pkey PRIMARY KEY (id);


--
-- Name: learning_modules learning_modules_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.learning_modules
    ADD CONSTRAINT learning_modules_pkey PRIMARY KEY (id);


--
-- Name: materials materials_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.materials
    ADD CONSTRAINT materials_pkey PRIMARY KEY (id);


--
-- Name: metrics metrics_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.metrics
    ADD CONSTRAINT metrics_pkey PRIMARY KEY (id);


--
-- Name: metrics metrics_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.metrics
    ADD CONSTRAINT metrics_slug_key UNIQUE (slug);


--
-- Name: organizations organizations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organizations
    ADD CONSTRAINT organizations_pkey PRIMARY KEY (id);


--
-- Name: private_assessments private_assessments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.private_assessments
    ADD CONSTRAINT private_assessments_pkey PRIMARY KEY (id);


--
-- Name: quizzes quizzes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quizzes
    ADD CONSTRAINT quizzes_pkey PRIMARY KEY (id);


--
-- Name: record_revisions record_revisions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.record_revisions
    ADD CONSTRAINT record_revisions_pkey PRIMARY KEY (id);


--
-- Name: regulatory_documents regulatory_documents_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.regulatory_documents
    ADD CONSTRAINT regulatory_documents_pkey PRIMARY KEY (id);


--
-- Name: regulatory_versions regulatory_versions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.regulatory_versions
    ADD CONSTRAINT regulatory_versions_pkey PRIMARY KEY (id);


--
-- Name: reports reports_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reports
    ADD CONSTRAINT reports_pkey PRIMARY KEY (id);


--
-- Name: research_publications research_publications_openalex_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.research_publications
    ADD CONSTRAINT research_publications_openalex_id_key UNIQUE (openalex_id);


--
-- Name: research_publications research_publications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.research_publications
    ADD CONSTRAINT research_publications_pkey PRIMARY KEY (id);


--
-- Name: review_queue review_queue_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.review_queue
    ADD CONSTRAINT review_queue_pkey PRIMARY KEY (id);


--
-- Name: safety_controls safety_controls_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.safety_controls
    ADD CONSTRAINT safety_controls_pkey PRIMARY KEY (id);


--
-- Name: saved_views saved_views_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saved_views
    ADD CONSTRAINT saved_views_pkey PRIMARY KEY (id);


--
-- Name: saved_views saved_views_token_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saved_views
    ADD CONSTRAINT saved_views_token_key UNIQUE (token);


--
-- Name: sectors sectors_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sectors
    ADD CONSTRAINT sectors_pkey PRIMARY KEY (id);


--
-- Name: sectors sectors_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sectors
    ADD CONSTRAINT sectors_slug_key UNIQUE (slug);


--
-- Name: security_controls security_controls_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.security_controls
    ADD CONSTRAINT security_controls_pkey PRIMARY KEY (id);


--
-- Name: simulation_models simulation_models_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.simulation_models
    ADD CONSTRAINT simulation_models_pkey PRIMARY KEY (id);


--
-- Name: simulation_runs simulation_runs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.simulation_runs
    ADD CONSTRAINT simulation_runs_pkey PRIMARY KEY (id);


--
-- Name: sources sources_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sources
    ADD CONSTRAINT sources_pkey PRIMARY KEY (id);


--
-- Name: sources sources_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.sources
    ADD CONSTRAINT sources_slug_key UNIQUE (slug);


--
-- Name: statistical_observations statistical_observations_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.statistical_observations
    ADD CONSTRAINT statistical_observations_pkey PRIMARY KEY (id);


--
-- Name: technologies technologies_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.technologies
    ADD CONSTRAINT technologies_pkey PRIMARY KEY (id);


--
-- Name: threat_categories threat_categories_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.threat_categories
    ADD CONSTRAINT threat_categories_pkey PRIMARY KEY (id);


--
-- Name: transport_archetypes transport_archetypes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.transport_archetypes
    ADD CONSTRAINT transport_archetypes_pkey PRIMARY KEY (id);


--
-- Name: transport_concepts transport_concepts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.transport_concepts
    ADD CONSTRAINT transport_concepts_pkey PRIMARY KEY (id);


--
-- Name: transport_modes transport_modes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.transport_modes
    ADD CONSTRAINT transport_modes_pkey PRIMARY KEY (id);


--
-- Name: assessment_responses uq_assessment_response; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assessment_responses
    ADD CONSTRAINT uq_assessment_response UNIQUE (assessment_id, question_key);


--
-- Name: bookmarks uq_bookmark; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bookmarks
    ADD CONSTRAINT uq_bookmark UNIQUE (user_id, path);


--
-- Name: dataset_versions uq_dataset_version; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dataset_versions
    ADD CONSTRAINT uq_dataset_version UNIQUE (dataset_id, version_label);


--
-- Name: industries uq_industry_system_code; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.industries
    ADD CONSTRAINT uq_industry_system_code UNIQUE (classification_system, code);


--
-- Name: knowledge_graph_edges uq_kg_edge; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_graph_edges
    ADD CONSTRAINT uq_kg_edge UNIQUE (source_key, target_key, rel_type);


--
-- Name: learning_modules uq_module_slug; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.learning_modules
    ADD CONSTRAINT uq_module_slug UNIQUE (course_id, slug);


--
-- Name: statistical_observations uq_observation; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.statistical_observations
    ADD CONSTRAINT uq_observation UNIQUE (metric_id, entity_key, region_code, period, dataset_version_id);


--
-- Name: record_revisions uq_record_revision; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.record_revisions
    ADD CONSTRAINT uq_record_revision UNIQUE (record_key, revision);


--
-- Name: user_profiles user_profiles_email_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_profiles
    ADD CONSTRAINT user_profiles_email_key UNIQUE (email);


--
-- Name: user_profiles user_profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_profiles
    ADD CONSTRAINT user_profiles_pkey PRIMARY KEY (id);


--
-- Name: user_sessions user_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT user_sessions_pkey PRIMARY KEY (id);


--
-- Name: user_sessions user_sessions_token_hash_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT user_sessions_token_hash_key UNIQUE (token_hash);


--
-- Name: ix_assessment_responses_assessment_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_assessment_responses_assessment_id ON public.assessment_responses USING btree (assessment_id);


--
-- Name: ix_assessment_templates_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_assessment_templates_category ON public.assessment_templates USING btree (category);


--
-- Name: ix_assessment_templates_classification; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_assessment_templates_classification ON public.assessment_templates USING btree (classification);


--
-- Name: ix_assessment_templates_sector_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_assessment_templates_sector_id ON public.assessment_templates USING btree (sector_id);


--
-- Name: ix_assessment_templates_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX ix_assessment_templates_slug ON public.assessment_templates USING btree (slug);


--
-- Name: ix_assessment_templates_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_assessment_templates_status ON public.assessment_templates USING btree (status);


--
-- Name: ix_audit_logs_action; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_audit_logs_action ON public.audit_logs USING btree (action);


--
-- Name: ix_audit_logs_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_audit_logs_at ON public.audit_logs USING btree (at);


--
-- Name: ix_bookmarks_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_bookmarks_user_id ON public.bookmarks USING btree (user_id);


--
-- Name: ix_dataset_versions_classification; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_dataset_versions_classification ON public.dataset_versions USING btree (classification);


--
-- Name: ix_dataset_versions_dataset_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_dataset_versions_dataset_id ON public.dataset_versions USING btree (dataset_id);


--
-- Name: ix_dataset_versions_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_dataset_versions_status ON public.dataset_versions USING btree (status);


--
-- Name: ix_datasets_source_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_datasets_source_id ON public.datasets USING btree (source_id);


--
-- Name: ix_glossary_terms_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_glossary_terms_category ON public.glossary_terms USING btree (category);


--
-- Name: ix_glossary_terms_classification; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_glossary_terms_classification ON public.glossary_terms USING btree (classification);


--
-- Name: ix_glossary_terms_sector_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_glossary_terms_sector_id ON public.glossary_terms USING btree (sector_id);


--
-- Name: ix_glossary_terms_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX ix_glossary_terms_slug ON public.glossary_terms USING btree (slug);


--
-- Name: ix_glossary_terms_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_glossary_terms_status ON public.glossary_terms USING btree (status);


--
-- Name: ix_guidance_topics_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_guidance_topics_category ON public.guidance_topics USING btree (category);


--
-- Name: ix_guidance_topics_classification; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_guidance_topics_classification ON public.guidance_topics USING btree (classification);


--
-- Name: ix_guidance_topics_module; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_guidance_topics_module ON public.guidance_topics USING btree (module);


--
-- Name: ix_guidance_topics_sector_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_guidance_topics_sector_id ON public.guidance_topics USING btree (sector_id);


--
-- Name: ix_guidance_topics_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX ix_guidance_topics_slug ON public.guidance_topics USING btree (slug);


--
-- Name: ix_guidance_topics_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_guidance_topics_status ON public.guidance_topics USING btree (status);


--
-- Name: ix_incident_lessons_incident_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_incident_lessons_incident_id ON public.incident_lessons USING btree (incident_id);


--
-- Name: ix_incidents_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_incidents_category ON public.incidents USING btree (category);


--
-- Name: ix_incidents_classification; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_incidents_classification ON public.incidents USING btree (classification);


--
-- Name: ix_incidents_incident_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_incidents_incident_category ON public.incidents USING btree (incident_category);


--
-- Name: ix_incidents_sector_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_incidents_sector_id ON public.incidents USING btree (sector_id);


--
-- Name: ix_incidents_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX ix_incidents_slug ON public.incidents USING btree (slug);


--
-- Name: ix_incidents_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_incidents_status ON public.incidents USING btree (status);


--
-- Name: ix_industries_code; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_industries_code ON public.industries USING btree (code);


--
-- Name: ix_industries_parent_code; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_industries_parent_code ON public.industries USING btree (parent_code);


--
-- Name: ix_industries_sector_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_industries_sector_id ON public.industries USING btree (sector_id);


--
-- Name: ix_industry_categories_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_industry_categories_category ON public.industry_categories USING btree (category);


--
-- Name: ix_industry_categories_classification; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_industry_categories_classification ON public.industry_categories USING btree (classification);


--
-- Name: ix_industry_categories_sector_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_industry_categories_sector_id ON public.industry_categories USING btree (sector_id);


--
-- Name: ix_industry_categories_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX ix_industry_categories_slug ON public.industry_categories USING btree (slug);


--
-- Name: ix_industry_categories_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_industry_categories_status ON public.industry_categories USING btree (status);


--
-- Name: ix_industry_classifications_industry_category_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_industry_classifications_industry_category_id ON public.industry_classifications USING btree (industry_category_id);


--
-- Name: ix_industry_classifications_industry_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_industry_classifications_industry_id ON public.industry_classifications USING btree (industry_id);


--
-- Name: ix_industry_relationships_classification; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_industry_relationships_classification ON public.industry_relationships USING btree (classification);


--
-- Name: ix_industry_relationships_kind; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_industry_relationships_kind ON public.industry_relationships USING btree (kind);


--
-- Name: ix_industry_relationships_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_industry_relationships_status ON public.industry_relationships USING btree (status);


--
-- Name: ix_ingestion_jobs_adapter; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_ingestion_jobs_adapter ON public.ingestion_jobs USING btree (adapter);


--
-- Name: ix_knowledge_graph_edges_classification; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_knowledge_graph_edges_classification ON public.knowledge_graph_edges USING btree (classification);


--
-- Name: ix_knowledge_graph_edges_rel_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_knowledge_graph_edges_rel_type ON public.knowledge_graph_edges USING btree (rel_type);


--
-- Name: ix_knowledge_graph_edges_source_key; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_knowledge_graph_edges_source_key ON public.knowledge_graph_edges USING btree (source_key);


--
-- Name: ix_knowledge_graph_edges_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_knowledge_graph_edges_status ON public.knowledge_graph_edges USING btree (status);


--
-- Name: ix_knowledge_graph_edges_target_key; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_knowledge_graph_edges_target_key ON public.knowledge_graph_edges USING btree (target_key);


--
-- Name: ix_knowledge_graph_nodes_classification; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_knowledge_graph_nodes_classification ON public.knowledge_graph_nodes USING btree (classification);


--
-- Name: ix_knowledge_graph_nodes_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_knowledge_graph_nodes_status ON public.knowledge_graph_nodes USING btree (status);


--
-- Name: ix_knowledge_graph_nodes_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_knowledge_graph_nodes_type ON public.knowledge_graph_nodes USING btree (type);


--
-- Name: ix_learning_courses_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_learning_courses_category ON public.learning_courses USING btree (category);


--
-- Name: ix_learning_courses_classification; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_learning_courses_classification ON public.learning_courses USING btree (classification);


--
-- Name: ix_learning_courses_level; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_learning_courses_level ON public.learning_courses USING btree (level);


--
-- Name: ix_learning_courses_sector_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_learning_courses_sector_id ON public.learning_courses USING btree (sector_id);


--
-- Name: ix_learning_courses_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX ix_learning_courses_slug ON public.learning_courses USING btree (slug);


--
-- Name: ix_learning_courses_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_learning_courses_status ON public.learning_courses USING btree (status);


--
-- Name: ix_learning_modules_course_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_learning_modules_course_id ON public.learning_modules USING btree (course_id);


--
-- Name: ix_materials_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_materials_category ON public.materials USING btree (category);


--
-- Name: ix_materials_classification; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_materials_classification ON public.materials USING btree (classification);


--
-- Name: ix_materials_sector_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_materials_sector_id ON public.materials USING btree (sector_id);


--
-- Name: ix_materials_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX ix_materials_slug ON public.materials USING btree (slug);


--
-- Name: ix_materials_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_materials_status ON public.materials USING btree (status);


--
-- Name: ix_metrics_domain; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_metrics_domain ON public.metrics USING btree (domain);


--
-- Name: ix_observation_lookup; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_observation_lookup ON public.statistical_observations USING btree (metric_id, entity_key, region_code, period);


--
-- Name: ix_organizations_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_organizations_category ON public.organizations USING btree (category);


--
-- Name: ix_organizations_classification; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_organizations_classification ON public.organizations USING btree (classification);


--
-- Name: ix_organizations_org_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_organizations_org_type ON public.organizations USING btree (org_type);


--
-- Name: ix_organizations_sector_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_organizations_sector_id ON public.organizations USING btree (sector_id);


--
-- Name: ix_organizations_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX ix_organizations_slug ON public.organizations USING btree (slug);


--
-- Name: ix_organizations_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_organizations_status ON public.organizations USING btree (status);


--
-- Name: ix_private_assessments_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_private_assessments_user_id ON public.private_assessments USING btree (user_id);


--
-- Name: ix_quizzes_course_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_quizzes_course_id ON public.quizzes USING btree (course_id);


--
-- Name: ix_record_revisions_record_key; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_record_revisions_record_key ON public.record_revisions USING btree (record_key);


--
-- Name: ix_regulatory_documents_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_regulatory_documents_category ON public.regulatory_documents USING btree (category);


--
-- Name: ix_regulatory_documents_classification; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_regulatory_documents_classification ON public.regulatory_documents USING btree (classification);


--
-- Name: ix_regulatory_documents_doc_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_regulatory_documents_doc_type ON public.regulatory_documents USING btree (doc_type);


--
-- Name: ix_regulatory_documents_sector_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_regulatory_documents_sector_id ON public.regulatory_documents USING btree (sector_id);


--
-- Name: ix_regulatory_documents_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX ix_regulatory_documents_slug ON public.regulatory_documents USING btree (slug);


--
-- Name: ix_regulatory_documents_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_regulatory_documents_status ON public.regulatory_documents USING btree (status);


--
-- Name: ix_regulatory_versions_document_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_regulatory_versions_document_id ON public.regulatory_versions USING btree (document_id);


--
-- Name: ix_reports_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_reports_user_id ON public.reports USING btree (user_id);


--
-- Name: ix_research_publications_classification; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_research_publications_classification ON public.research_publications USING btree (classification);


--
-- Name: ix_research_publications_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_research_publications_status ON public.research_publications USING btree (status);


--
-- Name: ix_research_publications_theme; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_research_publications_theme ON public.research_publications USING btree (theme);


--
-- Name: ix_research_publications_year; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_research_publications_year ON public.research_publications USING btree (year);


--
-- Name: ix_review_queue_state; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_review_queue_state ON public.review_queue USING btree (state);


--
-- Name: ix_safety_controls_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_safety_controls_category ON public.safety_controls USING btree (category);


--
-- Name: ix_safety_controls_classification; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_safety_controls_classification ON public.safety_controls USING btree (classification);


--
-- Name: ix_safety_controls_sector_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_safety_controls_sector_id ON public.safety_controls USING btree (sector_id);


--
-- Name: ix_safety_controls_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX ix_safety_controls_slug ON public.safety_controls USING btree (slug);


--
-- Name: ix_safety_controls_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_safety_controls_status ON public.safety_controls USING btree (status);


--
-- Name: ix_security_controls_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_security_controls_category ON public.security_controls USING btree (category);


--
-- Name: ix_security_controls_classification; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_security_controls_classification ON public.security_controls USING btree (classification);


--
-- Name: ix_security_controls_sector_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_security_controls_sector_id ON public.security_controls USING btree (sector_id);


--
-- Name: ix_security_controls_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX ix_security_controls_slug ON public.security_controls USING btree (slug);


--
-- Name: ix_security_controls_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_security_controls_status ON public.security_controls USING btree (status);


--
-- Name: ix_simulation_models_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_simulation_models_category ON public.simulation_models USING btree (category);


--
-- Name: ix_simulation_models_classification; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_simulation_models_classification ON public.simulation_models USING btree (classification);


--
-- Name: ix_simulation_models_sector_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_simulation_models_sector_id ON public.simulation_models USING btree (sector_id);


--
-- Name: ix_simulation_models_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX ix_simulation_models_slug ON public.simulation_models USING btree (slug);


--
-- Name: ix_simulation_models_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_simulation_models_status ON public.simulation_models USING btree (status);


--
-- Name: ix_simulation_runs_model_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_simulation_runs_model_slug ON public.simulation_runs USING btree (model_slug);


--
-- Name: ix_statistical_observations_classification; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_statistical_observations_classification ON public.statistical_observations USING btree (classification);


--
-- Name: ix_statistical_observations_dataset_version_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_statistical_observations_dataset_version_id ON public.statistical_observations USING btree (dataset_version_id);


--
-- Name: ix_statistical_observations_entity_key; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_statistical_observations_entity_key ON public.statistical_observations USING btree (entity_key);


--
-- Name: ix_statistical_observations_metric_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_statistical_observations_metric_id ON public.statistical_observations USING btree (metric_id);


--
-- Name: ix_statistical_observations_period; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_statistical_observations_period ON public.statistical_observations USING btree (period);


--
-- Name: ix_statistical_observations_region_code; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_statistical_observations_region_code ON public.statistical_observations USING btree (region_code);


--
-- Name: ix_statistical_observations_source_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_statistical_observations_source_id ON public.statistical_observations USING btree (source_id);


--
-- Name: ix_statistical_observations_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_statistical_observations_status ON public.statistical_observations USING btree (status);


--
-- Name: ix_technologies_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_technologies_category ON public.technologies USING btree (category);


--
-- Name: ix_technologies_classification; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_technologies_classification ON public.technologies USING btree (classification);


--
-- Name: ix_technologies_sector_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_technologies_sector_id ON public.technologies USING btree (sector_id);


--
-- Name: ix_technologies_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX ix_technologies_slug ON public.technologies USING btree (slug);


--
-- Name: ix_technologies_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_technologies_status ON public.technologies USING btree (status);


--
-- Name: ix_threat_categories_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_threat_categories_category ON public.threat_categories USING btree (category);


--
-- Name: ix_threat_categories_classification; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_threat_categories_classification ON public.threat_categories USING btree (classification);


--
-- Name: ix_threat_categories_sector_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_threat_categories_sector_id ON public.threat_categories USING btree (sector_id);


--
-- Name: ix_threat_categories_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX ix_threat_categories_slug ON public.threat_categories USING btree (slug);


--
-- Name: ix_threat_categories_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_threat_categories_status ON public.threat_categories USING btree (status);


--
-- Name: ix_transport_archetypes_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_transport_archetypes_category ON public.transport_archetypes USING btree (category);


--
-- Name: ix_transport_archetypes_classification; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_transport_archetypes_classification ON public.transport_archetypes USING btree (classification);


--
-- Name: ix_transport_archetypes_kind; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_transport_archetypes_kind ON public.transport_archetypes USING btree (kind);


--
-- Name: ix_transport_archetypes_sector_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_transport_archetypes_sector_id ON public.transport_archetypes USING btree (sector_id);


--
-- Name: ix_transport_archetypes_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX ix_transport_archetypes_slug ON public.transport_archetypes USING btree (slug);


--
-- Name: ix_transport_archetypes_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_transport_archetypes_status ON public.transport_archetypes USING btree (status);


--
-- Name: ix_transport_concepts_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_transport_concepts_category ON public.transport_concepts USING btree (category);


--
-- Name: ix_transport_concepts_classification; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_transport_concepts_classification ON public.transport_concepts USING btree (classification);


--
-- Name: ix_transport_concepts_sector_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_transport_concepts_sector_id ON public.transport_concepts USING btree (sector_id);


--
-- Name: ix_transport_concepts_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX ix_transport_concepts_slug ON public.transport_concepts USING btree (slug);


--
-- Name: ix_transport_concepts_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_transport_concepts_status ON public.transport_concepts USING btree (status);


--
-- Name: ix_transport_modes_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_transport_modes_category ON public.transport_modes USING btree (category);


--
-- Name: ix_transport_modes_classification; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_transport_modes_classification ON public.transport_modes USING btree (classification);


--
-- Name: ix_transport_modes_sector_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_transport_modes_sector_id ON public.transport_modes USING btree (sector_id);


--
-- Name: ix_transport_modes_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX ix_transport_modes_slug ON public.transport_modes USING btree (slug);


--
-- Name: ix_transport_modes_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_transport_modes_status ON public.transport_modes USING btree (status);


--
-- Name: ix_user_sessions_user_id; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX ix_user_sessions_user_id ON public.user_sessions USING btree (user_id);


--
-- Name: assessment_responses assessment_responses_assessment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assessment_responses
    ADD CONSTRAINT assessment_responses_assessment_id_fkey FOREIGN KEY (assessment_id) REFERENCES public.private_assessments(id) ON DELETE CASCADE;


--
-- Name: assessment_templates assessment_templates_sector_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.assessment_templates
    ADD CONSTRAINT assessment_templates_sector_id_fkey FOREIGN KEY (sector_id) REFERENCES public.sectors(id);


--
-- Name: bookmarks bookmarks_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.bookmarks
    ADD CONSTRAINT bookmarks_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.user_profiles(id) ON DELETE CASCADE;


--
-- Name: dataset_versions dataset_versions_dataset_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.dataset_versions
    ADD CONSTRAINT dataset_versions_dataset_id_fkey FOREIGN KEY (dataset_id) REFERENCES public.datasets(id);


--
-- Name: datasets datasets_source_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.datasets
    ADD CONSTRAINT datasets_source_id_fkey FOREIGN KEY (source_id) REFERENCES public.sources(id);


--
-- Name: glossary_terms glossary_terms_sector_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.glossary_terms
    ADD CONSTRAINT glossary_terms_sector_id_fkey FOREIGN KEY (sector_id) REFERENCES public.sectors(id);


--
-- Name: guidance_topics guidance_topics_sector_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.guidance_topics
    ADD CONSTRAINT guidance_topics_sector_id_fkey FOREIGN KEY (sector_id) REFERENCES public.sectors(id);


--
-- Name: incident_lessons incident_lessons_incident_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incident_lessons
    ADD CONSTRAINT incident_lessons_incident_id_fkey FOREIGN KEY (incident_id) REFERENCES public.incidents(id) ON DELETE CASCADE;


--
-- Name: incidents incidents_sector_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.incidents
    ADD CONSTRAINT incidents_sector_id_fkey FOREIGN KEY (sector_id) REFERENCES public.sectors(id);


--
-- Name: industries industries_sector_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.industries
    ADD CONSTRAINT industries_sector_id_fkey FOREIGN KEY (sector_id) REFERENCES public.sectors(id);


--
-- Name: industry_categories industry_categories_sector_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.industry_categories
    ADD CONSTRAINT industry_categories_sector_id_fkey FOREIGN KEY (sector_id) REFERENCES public.sectors(id);


--
-- Name: industry_classifications industry_classifications_industry_category_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.industry_classifications
    ADD CONSTRAINT industry_classifications_industry_category_id_fkey FOREIGN KEY (industry_category_id) REFERENCES public.industry_categories(id) ON DELETE CASCADE;


--
-- Name: industry_classifications industry_classifications_industry_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.industry_classifications
    ADD CONSTRAINT industry_classifications_industry_id_fkey FOREIGN KEY (industry_id) REFERENCES public.industries(id) ON DELETE CASCADE;


--
-- Name: knowledge_graph_edges knowledge_graph_edges_source_key_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_graph_edges
    ADD CONSTRAINT knowledge_graph_edges_source_key_fkey FOREIGN KEY (source_key) REFERENCES public.knowledge_graph_nodes(key) ON DELETE CASCADE;


--
-- Name: knowledge_graph_edges knowledge_graph_edges_target_key_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_graph_edges
    ADD CONSTRAINT knowledge_graph_edges_target_key_fkey FOREIGN KEY (target_key) REFERENCES public.knowledge_graph_nodes(key) ON DELETE CASCADE;


--
-- Name: knowledge_graph_nodes knowledge_graph_nodes_sector_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.knowledge_graph_nodes
    ADD CONSTRAINT knowledge_graph_nodes_sector_id_fkey FOREIGN KEY (sector_id) REFERENCES public.sectors(id);


--
-- Name: learning_courses learning_courses_sector_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.learning_courses
    ADD CONSTRAINT learning_courses_sector_id_fkey FOREIGN KEY (sector_id) REFERENCES public.sectors(id);


--
-- Name: learning_modules learning_modules_course_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.learning_modules
    ADD CONSTRAINT learning_modules_course_id_fkey FOREIGN KEY (course_id) REFERENCES public.learning_courses(id) ON DELETE CASCADE;


--
-- Name: materials materials_sector_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.materials
    ADD CONSTRAINT materials_sector_id_fkey FOREIGN KEY (sector_id) REFERENCES public.sectors(id);


--
-- Name: organizations organizations_sector_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.organizations
    ADD CONSTRAINT organizations_sector_id_fkey FOREIGN KEY (sector_id) REFERENCES public.sectors(id);


--
-- Name: private_assessments private_assessments_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.private_assessments
    ADD CONSTRAINT private_assessments_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.user_profiles(id) ON DELETE CASCADE;


--
-- Name: quizzes quizzes_course_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quizzes
    ADD CONSTRAINT quizzes_course_id_fkey FOREIGN KEY (course_id) REFERENCES public.learning_courses(id) ON DELETE CASCADE;


--
-- Name: regulatory_documents regulatory_documents_sector_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.regulatory_documents
    ADD CONSTRAINT regulatory_documents_sector_id_fkey FOREIGN KEY (sector_id) REFERENCES public.sectors(id);


--
-- Name: regulatory_versions regulatory_versions_document_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.regulatory_versions
    ADD CONSTRAINT regulatory_versions_document_id_fkey FOREIGN KEY (document_id) REFERENCES public.regulatory_documents(id) ON DELETE CASCADE;


--
-- Name: reports reports_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.reports
    ADD CONSTRAINT reports_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.user_profiles(id) ON DELETE CASCADE;


--
-- Name: review_queue review_queue_decided_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.review_queue
    ADD CONSTRAINT review_queue_decided_by_fkey FOREIGN KEY (decided_by) REFERENCES public.user_profiles(id) ON DELETE SET NULL;


--
-- Name: safety_controls safety_controls_sector_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.safety_controls
    ADD CONSTRAINT safety_controls_sector_id_fkey FOREIGN KEY (sector_id) REFERENCES public.sectors(id);


--
-- Name: saved_views saved_views_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.saved_views
    ADD CONSTRAINT saved_views_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.user_profiles(id) ON DELETE SET NULL;


--
-- Name: security_controls security_controls_sector_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.security_controls
    ADD CONSTRAINT security_controls_sector_id_fkey FOREIGN KEY (sector_id) REFERENCES public.sectors(id);


--
-- Name: simulation_models simulation_models_sector_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.simulation_models
    ADD CONSTRAINT simulation_models_sector_id_fkey FOREIGN KEY (sector_id) REFERENCES public.sectors(id);


--
-- Name: statistical_observations statistical_observations_dataset_version_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.statistical_observations
    ADD CONSTRAINT statistical_observations_dataset_version_id_fkey FOREIGN KEY (dataset_version_id) REFERENCES public.dataset_versions(id);


--
-- Name: statistical_observations statistical_observations_metric_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.statistical_observations
    ADD CONSTRAINT statistical_observations_metric_id_fkey FOREIGN KEY (metric_id) REFERENCES public.metrics(id);


--
-- Name: statistical_observations statistical_observations_region_code_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.statistical_observations
    ADD CONSTRAINT statistical_observations_region_code_fkey FOREIGN KEY (region_code) REFERENCES public.geographic_regions(code);


--
-- Name: statistical_observations statistical_observations_source_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.statistical_observations
    ADD CONSTRAINT statistical_observations_source_id_fkey FOREIGN KEY (source_id) REFERENCES public.sources(id);


--
-- Name: technologies technologies_sector_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.technologies
    ADD CONSTRAINT technologies_sector_id_fkey FOREIGN KEY (sector_id) REFERENCES public.sectors(id);


--
-- Name: threat_categories threat_categories_sector_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.threat_categories
    ADD CONSTRAINT threat_categories_sector_id_fkey FOREIGN KEY (sector_id) REFERENCES public.sectors(id);


--
-- Name: transport_archetypes transport_archetypes_sector_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.transport_archetypes
    ADD CONSTRAINT transport_archetypes_sector_id_fkey FOREIGN KEY (sector_id) REFERENCES public.sectors(id);


--
-- Name: transport_concepts transport_concepts_sector_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.transport_concepts
    ADD CONSTRAINT transport_concepts_sector_id_fkey FOREIGN KEY (sector_id) REFERENCES public.sectors(id);


--
-- Name: transport_modes transport_modes_sector_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.transport_modes
    ADD CONSTRAINT transport_modes_sector_id_fkey FOREIGN KEY (sector_id) REFERENCES public.sectors(id);


--
-- Name: user_sessions user_sessions_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_sessions
    ADD CONSTRAINT user_sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.user_profiles(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--


